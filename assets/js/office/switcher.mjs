import { el } from './ui.mjs';

const title = document.querySelector('.suite-title');
const trigger = el('button', { type: 'button', textContent: 'Apps ▾', 'aria-label': 'Switch OfficeOS apps' });
const menu = el('nav', { id: 'suite-menu', popover: 'auto', 'aria-label': 'OfficeOS apps' });
trigger.setAttribute('popovertarget', menu.id);
for (const [slug, label] of [['writer', 'Writer'], ['data-studio', 'Data Studio'], ['slides', 'Slides']]) {
  const link = el('a', { href: slug + '.html' },
    el('span', { className: 'suite-icon ' + slug, 'aria-hidden': 'true' }), label);
  if (title.querySelector('.' + slug)) link.setAttribute('aria-current', 'page');
  menu.append(link);
}
menu.append(el('a', { href:'office-os.html#files' }, 'My files & folders'));
title.append(trigger);
title.after(menu);
menu.addEventListener('beforetoggle', () => {
  const box = trigger.getBoundingClientRect();
  menu.style.left = Math.max(6, Math.min(box.left, innerWidth - 220)) + 'px';
  menu.style.top = Math.max(6, Math.min(box.bottom + 4, innerHeight - 214)) + 'px';
});
window.addEventListener('resize', () => menu.hidePopover());

// Wait for queued writes before leaving through Office navigation.
document.addEventListener('click', async event => {
  const link = event.target.closest('.suite-title a, #suite-menu a, [data-files] a, .tutor-start');
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const writes = [];
  document.dispatchEvent(new CustomEvent('office:leave', { detail:{ wait: promise => writes.push(promise) } }));
  if (!(await Promise.all(writes)).includes(false)) location.assign(link.href);
});
