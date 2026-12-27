(() => {
  const cards = [...document.querySelectorAll('.ds-card')];
  const filters = document.querySelectorAll('[data-filter]');
  const last = document.querySelector('.ds-last');
  const key = 'classroomos:design-studio:last';
  function showLast(card) {
    if (!card) return;
    last.href = card.href;
    last.textContent = 'Reopen ' + card.querySelector('strong').textContent + ' ↗';
    last.hidden = false;
  }
  try { showLast(cards.find(card => card.pathname === localStorage.getItem(key))); } catch {}
  for (const card of cards) {
    card.addEventListener('click', () => {
      showLast(card);
      try { localStorage.setItem(key, card.pathname); } catch {}
    });
  }
  for (const button of filters) {
    button.addEventListener('click', () => {
      const group = button.dataset.filter;
      for (const item of filters) item.setAttribute('aria-pressed', String(item === button));
      for (const card of cards) card.hidden = group !== 'all' && group !== card.dataset.group;
    });
  }
  document.querySelector('.ds-controls').hidden = false;
})();
