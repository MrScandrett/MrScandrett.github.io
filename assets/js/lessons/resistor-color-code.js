// Resistor Color Code: the band picker, the value it gives and the practice rounds.
// Loaded by lessons/engineering/arduino-and-electronics/resistor-color-code.html
(function () {
  const resistorColors = [
    { key: 'black', label: 'Black', value: 0, color: '#111111' },
    { key: 'brown', label: 'Brown', value: 1, color: '#7c4a21' },
    { key: 'red', label: 'Red', value: 2, color: '#dc2626' },
    { key: 'orange', label: 'Orange', value: 3, color: '#f97316' },
    { key: 'yellow', label: 'Yellow', value: 4, color: '#facc15' },
    { key: 'green', label: 'Green', value: 5, color: '#16a34a' },
    { key: 'blue', label: 'Blue', value: 6, color: '#2563eb' },
    { key: 'violet', label: 'Violet', value: 7, color: '#7c3aed' },
    { key: 'gray', label: 'Gray', value: 8, color: '#94a3b8' },
    { key: 'white', label: 'White', value: 9, color: '#f8fafc' }
  ];

  const multipliers = [
    { key: 'black', label: 'Black ×1', value: 1, color: '#111111' },
    { key: 'brown', label: 'Brown ×10', value: 10, color: '#7c4a21' },
    { key: 'red', label: 'Red ×100', value: 100, color: '#dc2626' },
    { key: 'orange', label: 'Orange ×1k', value: 1000, color: '#f97316' },
    { key: 'yellow', label: 'Yellow ×10k', value: 10000, color: '#facc15' },
    { key: 'green', label: 'Green ×100k', value: 100000, color: '#16a34a' },
    { key: 'blue', label: 'Blue ×1M', value: 1000000, color: '#2563eb' },
    { key: 'violet', label: 'Violet ×10M', value: 10000000, color: '#7c3aed' },
    { key: 'gray', label: 'Gray ×100M', value: 100000000, color: '#94a3b8' },
    { key: 'white', label: 'White ×1G', value: 1000000000, color: '#f8fafc' },
    { key: 'gold', label: 'Gold ×0.1', value: 0.1, color: '#d4af37' },
    { key: 'silver', label: 'Silver ×0.01', value: 0.01, color: '#c0c0c0' }
  ];

  const tolerances = [
    { key: 'gold', label: 'Gold ±5%', value: 5, color: '#d4af37' },
    { key: 'silver', label: 'Silver ±10%', value: 10, color: '#c0c0c0' },
    { key: 'brown', label: 'Brown ±1%', value: 1, color: '#7c4a21' },
    { key: 'red', label: 'Red ±2%', value: 2, color: '#dc2626' },
    { key: 'green', label: 'Green ±0.5%', value: 0.5, color: '#16a34a' },
    { key: 'blue', label: 'Blue ±0.25%', value: 0.25, color: '#2563eb' },
    { key: 'violet', label: 'Violet ±0.1%', value: 0.1, color: '#7c3aed' },
    { key: 'gray', label: 'Gray ±0.05%', value: 0.05, color: '#94a3b8' }
  ];
  const ppmOptions = [
    { key: 'black', label: 'Black 250 ppm/°C', value: 250, color: '#111111' },
    { key: 'green', label: 'Green 20 ppm/°C', value: 20, color: '#16a34a' },
    { key: 'gray', label: 'Gray 1 ppm/°C', value: 1, color: '#94a3b8' },
    { key: 'brown', label: 'Brown 100 ppm/°C', value: 100, color: '#7c4a21' },
    { key: 'red', label: 'Red 50 ppm/°C', value: 50, color: '#dc2626' },
    { key: 'orange', label: 'Orange 15 ppm/°C', value: 15, color: '#f97316' },
    { key: 'yellow', label: 'Yellow 25 ppm/°C', value: 25, color: '#facc15' },
    { key: 'blue', label: 'Blue 10 ppm/°C', value: 10, color: '#2563eb' },
    { key: 'violet', label: 'Violet 5 ppm/°C', value: 5, color: '#7c3aed' }
  ];

  const defaultBandSets = {
    4: ['red', 'red', 'brown', 'gold'],
    5: ['brown', 'black', 'black', 'red', 'brown'],
    6: ['brown', 'black', 'black', 'red', 'brown', 'blue']
  };
  const bandLayouts = {
    4: ['215', '263', '311', '404'],
    5: ['202', '244', '286', '328', '412'],
    6: ['190', '229', '268', '307', '386', '425']
  };
  const bandHelp = {
    4: 'Most classroom resistors are 4-band parts.',
    5: '5-band resistors add a third significant digit for more precise values.',
    6: '6-band resistors add temperature coefficient data for precision circuits.'
  };

  const bandTabs = document.querySelectorAll('.ec-band-tab');
  const controlsWrap = document.getElementById('resistor-controls');
  const legend = document.getElementById('resistor-legend');
  const valueEl = document.getElementById('resistor-value');
  const metaEl = document.getElementById('resistor-meta');
  const toleranceEl = document.getElementById('resistor-tolerance');
  const bandLabelsEl = document.getElementById('resistor-band-labels');
  const ppmEl = document.getElementById('resistor-ppm');
  const helpEl = document.getElementById('resistor-help');
  const titleEl = document.getElementById('resistor-title');
  let currentResistance = 220;
  let challenge = false;
  let challengeIndex = 0;
  let bandCount = 4;
  let bands = defaultBandSets[4].slice();

  function fillSelect(select, items, selectedKey) {
    select.innerHTML = '';
    items.forEach(function (item) {
      const option = document.createElement('option');
      option.value = item.key;
      option.textContent = items === resistorColors || items.length === 9 ? item.label + ' = ' + item.value : item.label;
      if (item.key === selectedKey) option.selected = true;
      select.appendChild(option);
    });
  }

  function findByKey(items, key) {
    return items.find(function (item) { return item.key === key; });
  }

  function formatResistance(value) {
    const scale = value >= 1e9 ? 1e9 : value >= 1e6 ? 1e6 : value >= 1e3 ? 1e3 : 1;
    const unit = scale === 1e9 ? 'GΩ' : scale === 1e6 ? 'MΩ' : scale === 1e3 ? 'kΩ' : 'Ω';
    return Number((value / scale).toPrecision(12)).toLocaleString('en-US', {maximumFractionDigits: 8}) + ' ' + unit;
  }

  function setBand(id, color) {
    const el = document.getElementById(id);
    if (!el) return;
    el.setAttribute('fill', color === '#d4af37' ? 'url(#resistor-gold)' : color === '#c0c0c0' ? 'url(#resistor-silver)' : color);
    el.setAttribute('stroke', color === '#f8fafc' ? '#cbd5e1' : '#00000020');
    el.setAttribute('stroke-width', '1');
  }

  function renderLegend() {
    const chips = [
      { label: 'Black', color: '#111111' },
      { label: 'Brown', color: '#7c4a21' },
      { label: 'Red', color: '#dc2626' },
      { label: 'Orange', color: '#f97316' },
      { label: 'Yellow', color: '#facc15' },
      { label: 'Green', color: '#16a34a' },
      { label: 'Blue', color: '#2563eb' },
      { label: 'Violet', color: '#7c3aed' },
      { label: 'Gray', color: '#94a3b8' },
      { label: 'White', color: '#f8fafc' },
      { label: 'Gold', color: '#d4af37' },
      { label: 'Silver', color: '#c0c0c0' }
    ];
    chips.forEach(function (chip) {
      const el = document.createElement('div');
      el.className = 'ec-band-chip';
      el.innerHTML = '<span style="background:' + chip.color + ';"></span>' + chip.label;
      if (chips.indexOf(chip) < 10) el.append(' = ' + chips.indexOf(chip));
      legend.appendChild(el);
    });
  }

  function getRoleLabel(index) {
    if (bandCount === 4) {
      if (index < 2) return 'Digit ' + (index + 1);
      if (index === 2) return 'Multiplier';
      return 'Tolerance';
    }
    if (bandCount === 5) {
      if (index < 3) return 'Digit ' + (index + 1);
      if (index === 3) return 'Multiplier';
      return 'Tolerance';
    }
    if (index < 3) return 'Digit ' + (index + 1);
    if (index === 3) return 'Multiplier';
    if (index === 4) return 'Tolerance';
    return 'Temp Coefficient';
  }

  function getBandOptions(index) {
    if (bandCount === 4) {
      if (index < 2) return index === 0 ? resistorColors.slice(1) : resistorColors;
      if (index === 2) return multipliers;
      return tolerances;
    }
    if (bandCount === 5) {
      if (index < 3) return index === 0 ? resistorColors.slice(1) : resistorColors;
      if (index === 3) return multipliers;
      return tolerances;
    }
    if (index < 3) return index === 0 ? resistorColors.slice(1) : resistorColors;
    if (index === 3) return multipliers;
    if (index === 4) return tolerances;
    return ppmOptions;
  }

  function updateBandLayout() {
    const positions = bandLayouts[bandCount];
    for (let i = 1; i <= 6; i++) {
      const bandEl = document.getElementById('band-' + i);
      if (!bandEl) continue;
      if (i <= bandCount) {
        bandEl.style.display = 'block';
        const x = Number(positions[i - 1]);
        bandEl.setAttribute('d', 'M' + x + ' 62 Q' + (x + 7) + ' 112 ' + x + ' 162 L' + (x + 20) + ' 162 Q' + (x + 27) + ' 112 ' + (x + 20) + ' 62 Z');
      } else {
        bandEl.style.display = 'none';
      }
    }
    const annotations = document.getElementById('band-annotations');
    annotations.replaceChildren();
    positions.forEach(function (x, index) {
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('x', Number(x) + 12); text.setAttribute('y', '185');
      text.setAttribute('text-anchor', 'middle'); text.setAttribute('fill', '#f8fafc'); text.setAttribute('font-size', '13');
      text.textContent = index + 1; annotations.appendChild(text);
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      line.setAttribute('d', 'M' + (Number(x) + 12) + ' 160 v10'); line.setAttribute('stroke', '#91afc2'); annotations.appendChild(line);
      const role = text.cloneNode(); role.setAttribute('y', '207'); role.setAttribute('font-size', '10');
      role.textContent = getRoleLabel(index).replace('Multiplier', '×').replace('Tolerance', '± %').replace('Temp Coefficient', 'TCR'); annotations.appendChild(role);
    });
    titleEl.textContent = bandCount + '-band axial resistor';
    helpEl.textContent = bandHelp[bandCount];
  }

  function renderControls() {
    controlsWrap.innerHTML = '';
    bands.forEach(function (selectedKey, index) {
      const field = document.createElement('div');
      field.className = 'ec-field';
      const label = document.createElement('label');
      const select = document.createElement('select');
      label.setAttribute('for', 'resistor-select-' + index);
      label.textContent = (index + 1) + ' · ' + getRoleLabel(index);
      select.id = 'resistor-select-' + index;
      fillSelect(select, getBandOptions(index), selectedKey);
      select.addEventListener('change', function () {
        bands[index] = select.value;
        updateResistor();
      });
      field.appendChild(label);
      field.appendChild(select);
      controlsWrap.appendChild(field);
    });
  }

  function updateResistor() {
    const sigBands = bandCount === 4 ? 2 : 3;
    let digitsValue = '';
    for (let i = 0; i < sigBands; i++) {
      const digit = findByKey(resistorColors, bands[i]);
      digitsValue += digit.value;
      setBand('band-' + (i + 1), digit.color);
    }
    const multiplier = findByKey(multipliers, bands[sigBands]);
    const tolerance = findByKey(tolerances, bands[sigBands + 1]);
    const resistance = Number(digitsValue) * multiplier.value;
    setBand('band-' + (sigBands + 1), multiplier.color);
    setBand('band-' + (sigBands + 2), tolerance.color);
    if (bandCount === 6) {
      const ppm = findByKey(ppmOptions, bands[5]);
      setBand('band-6', ppm.color);
      ppmEl.textContent = ppm.value + ' ppm/°C temperature coefficient';
    } else if (bandCount === 5) {
      ppmEl.textContent = 'Precision resistor with tighter band coding';
    } else {
      ppmEl.textContent = 'Standard classroom resistor';
    }
    currentResistance = resistance;
    document.getElementById('resistor-range').textContent = formatResistance(resistance * (1 - tolerance.value / 100)) + ' to ' + formatResistance(resistance * (1 + tolerance.value / 100));
    valueEl.textContent = formatResistance(resistance);
    metaEl.textContent = 'digits ' + digitsValue + ' × ' + multiplier.value.toLocaleString();
    toleranceEl.textContent = 'tolerance ±' + tolerance.value + '%';
    bandLabelsEl.textContent = bands.map(function (key) {
      const item = findByKey(resistorColors, key) || findByKey(multipliers, key) || findByKey(tolerances, key) || findByKey(ppmOptions, key);
      return item ? item.label.split(' ')[0] : key;
    }).join(' • ');
    document.getElementById('resistor-picture').setAttribute('aria-label', bandCount + '-band resistor: ' + bandLabelsEl.textContent);
  }

  function setBandCount(nextCount) {
    bandCount = nextCount;
    bands = defaultBandSets[nextCount].slice();
    bandTabs.forEach(function (tab) {
      const isActive = Number(tab.dataset.bandCount) === nextCount;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    updateBandLayout();
    renderControls();
    updateResistor();
  }

  bandTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      setBandCount(Number(tab.dataset.bandCount));
    });
  });

  function exitPractice() {
    challenge = false;
    document.getElementById('decoder-answer').hidden = false;
    document.getElementById('practice-cover').hidden = true;
    document.getElementById('practice-form').hidden = true;
    controlsWrap.hidden = false;
    bandTabs.forEach(tab => tab.disabled = false);
    document.querySelectorAll('.ec-lab-actions button').forEach(button => button.disabled = false);
    document.getElementById('practice-feedback').textContent = '';
  }
  document.getElementById('new-challenge').addEventListener('click', function () {
    const examples = [[4, ['red','red','brown','gold']], [4, ['yellow','violet','red','gold']], [5, ['brown','black','black','red','brown']], [4, ['brown','black','gold','gold']], [6, ['orange','orange','black','brown','brown','blue']]];
    const example = examples[challengeIndex++ % examples.length];
    setBandCount(example[0]); bands = example[1].slice(); renderControls(); updateResistor();
    challenge = true;
    document.getElementById('decoder-answer').hidden = true;
    document.getElementById('practice-cover').hidden = false;
    document.getElementById('practice-form').hidden = false;
    controlsWrap.hidden = true;
    bandTabs.forEach(tab => tab.disabled = true);
    document.querySelectorAll('.ec-lab-actions button').forEach(button => button.disabled = true);
    document.getElementById('practice-value').value = '';
    document.getElementById('practice-unit').value = '1';
    document.getElementById('practice-feedback').textContent = 'Challenge ' + challengeIndex + ': ' + bandLabelsEl.textContent + '.';
    this.textContent = 'Next challenge';
    document.getElementById('practice-value').focus();
  });
  document.getElementById('practice-form').addEventListener('submit', function (event) {
    event.preventDefault(); if (!challenge) return;
    const guess = Number(document.getElementById('practice-value').value) * Number(document.getElementById('practice-unit').value);
    const correct = Math.abs(guess - currentResistance) <= currentResistance * 1e-9;
    document.getElementById('practice-feedback').textContent = correct ? 'Correct! ' + metaEl.textContent + ' = ' + valueEl.textContent + '. ' + toleranceEl.textContent + '.' : 'Try again. Join the digit bands first, then multiply. Check your unit: 1 kΩ = 1,000 Ω.';
    if (correct) { document.getElementById('decoder-answer').hidden = false; document.getElementById('practice-cover').hidden = true; }
  });
  document.getElementById('practice-hint').addEventListener('click', function () {
    document.getElementById('practice-feedback').textContent = 'Use the first ' + (bandCount === 4 ? 'two' : 'three') + ' bands as digits. ' + bands[bandCount === 4 ? 2 : 3] + ' is the multiplier. Gold multiplies by 0.1; silver by 0.01.';
  });
  document.getElementById('practice-exit').addEventListener('click', exitPractice);
  document.getElementById('decoder-reset').addEventListener('click', function () { exitPractice(); setBandCount(4); });
  document.getElementById('load-220').addEventListener('click', function () { setBandCount(4); });
  document.getElementById('load-10k').addEventListener('click', function () { setBandCount(4); bands = ['brown','black','orange','gold']; renderControls(); updateResistor(); });
  document.getElementById('quiz-reset').addEventListener('click', function () {
    document.querySelectorAll('.ec-option').forEach(button => { button.disabled = false; button.classList.remove('is-correct','is-wrong'); });
    document.querySelectorAll('.ec-q-feedback').forEach(el => el.textContent = '');
  });
  document.getElementById('load-1g').addEventListener('click', function () {
    exitPractice(); setBandCount(4); bands = ['brown', 'black', 'gray', 'gold']; renderControls(); updateResistor();
    document.getElementById('resistor-picture').scrollIntoView({behavior: 'auto', block: 'center'});
    document.getElementById('resistor-select-0').focus({preventScroll:true});
  });
  renderLegend();
  setBandCount(4);

  document.querySelectorAll('.ec-question').forEach(function (question) {
    const answer = question.dataset.answer;
    const explanation = question.dataset.explanation;
    const feedback = question.querySelector('.ec-q-feedback');
    const options = question.querySelectorAll('.ec-option');

    options.forEach(function (option) {
      option.addEventListener('click', function () {
        if (option.disabled) return;
        options.forEach(function (item) {
          item.disabled = true;
          item.classList.remove('is-correct', 'is-wrong');
          if (item.dataset.choice === answer) item.classList.add('is-correct');
        });
        if (option.dataset.choice !== answer) option.classList.add('is-wrong');
        if (option.dataset.choice === answer) {
          feedback.textContent = 'Correct. ' + explanation;
          feedback.style.color = '#248a3d';
        } else {
          feedback.textContent = 'Not quite. ' + explanation;
          feedback.style.color = '#c0392b';
        }
      });
    });
  });
})();
