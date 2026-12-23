// Keep the native menus as the single source of truth for both layouts.
export function mountEarthConsole() {
  const find = selector => document.querySelector(selector);
  const wrap = find('.cs-wrap');
  const rail = document.createElement('aside');
  const instruments = document.createElement('div');
  const dock = find('#fieldwork');
  const nav = find('.station-nav');
  const legend = find('#flow-bar');
  const title = document.createElement('div');
  title.className = 'instrument-title';
  find('.station').prepend(title);
  rail.className = 'earth-rail';
  rail.innerHTML = '<div class="energy-meter">Regional energy <br></div>';
  rail.firstChild.append(find('#site-energy'));
  rail.append(nav);
  instruments.className = 'earth-instruments';
  instruments.innerHTML = '<div class="instrument-title">Planet readings</div>';
  instruments.append(find('#globe-telemetry'), find('#council'));
  wrap.prepend(rail);
  wrap.append(instruments, dock);
  wrap.classList.add('earth-console');

  let lastMap;
  function syncView() {
    const tab = nav.querySelector('[aria-pressed=true]');
    if (!legend.hidden) lastMap = tab;
    dock.hidden = legend.hidden;
    title.textContent = 'Earth monitor  /  ' + tab.textContent;
  }
  nav.addEventListener('click', syncView);
  syncView();

  for (const select of [find('#map-layer'), find('#flow-layer'), find('#site-tool')]) {
    const bank = document.createElement('div');
    bank.className = 'instrument-bank';
    bank.setAttribute('role', 'group');
    bank.setAttribute('aria-label', select.getAttribute('aria-label'));
    if (select.id === 'site-tool') {
      dock.prepend(bank);
      dock.classList.toggle('extended-tools', select.options.length > 8);
    }
    else rail.append(bank);
    const buttons = Array.from(select.options, option => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option.value ? option.textContent : 'Inspect';
      button.title = option.title || button.textContent;
      button.addEventListener('click', () => {
        if (legend.hidden) lastMap.click();
        select.value = option.value;
        select.dispatchEvent(new Event('change', {bubbles:true}));
      });
      bank.append(button);
      return button;
    });
    function syncSelection() {
      buttons.forEach((button, i) => {
        button.disabled = select.options[i].disabled;
        button.setAttribute('aria-pressed', String(i === select.selectedIndex));
      });
    }
    select.addEventListener('change', syncSelection);
    syncSelection();
  }
}
