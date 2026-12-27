// For the downloads that open in a browser: says when the website has a newer version. The build fills in data-app and data-version.
// They can't replace themselves, so it links to the download page. Offline, nothing happens.
(async ({ app, version }) => {
  const site = 'https://mrscandrett.fun/', key = 'classroomos:update-dismissed:' + app;
  const store = (value) => { try { return value ? localStorage.setItem(key, value) : localStorage.getItem(key); } catch { return null; } };
  try {
    const answer = await fetch(site + 'downloads/app-updates.json', { cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer' });
    const latest = JSON.parse((await answer.json()).payload).apps[app];
    if (latest.version.localeCompare(version, 'en', { numeric: true }) <= 0 || store() === latest.version) return;
    const bar = document.createElement('div'), link = document.createElement('a'), close = document.createElement('button');
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;z-index:99999;right:12px;bottom:12px;max-width:calc(100vw - 24px);box-sizing:border-box;display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:10px 14px;border-radius:10px;background:#142334;color:#fff;font:15px/1.4 system-ui,sans-serif;box-shadow:0 4px 18px #0008';
    link.href = new URL(latest.page, site).href;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = 'Get the new version';
    link.style.color = '#abf5dc';
    close.type = 'button';
    close.textContent = 'Not now';
    close.style.cssText = 'font:inherit;color:inherit;background:none;border:1px solid #fff8;border-radius:6px;padding:4px 10px;cursor:pointer';
    close.onclick = () => { store(latest.version); bar.remove(); };
    bar.append(`${latest.name} ${latest.version} is available. You have ${version}.`, link, close);
    document.body.append(bar);
  } catch { /* offline */ }
})(document.currentScript.dataset);
