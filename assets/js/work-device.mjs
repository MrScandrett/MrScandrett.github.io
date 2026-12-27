const get = id => document.getElementById('mw-' + id);
const prepare = get('prepare'), install = get('install'), status = get('ready');
let promptEvent, working = false, ready = false;

function draw() {
  get('network').textContent = (navigator.onLine ? 'Online' : 'Offline') +
    (ready ? ' · Saved on device' : '');
  prepare.disabled = working || !navigator.onLine || !navigator.serviceWorker;
}
function ask(worker, command) {
  return new Promise(resolve => {
    const channel = new MessageChannel();
    const finish = result => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(result);
    };
    const timer = setTimeout(() => finish(false), command === 'work-check' ? 5000 : 90000);
    channel.port1.onmessage = event => finish(event.data === true);
    worker.postMessage(command, [channel.port2]);
  });
}
async function check(save = false) {
  if (working) return;
  const worker = navigator.serviceWorker?.controller;
  if (!worker) {
    if (save) status.textContent = 'Reload the published site while online to enable offline access.';
    return;
  }
  working = true;
  draw();
  if (save) status.textContent = 'Saving workspace pages and tools…';
  try {
    ready = await ask(worker, save ? 'work-prepare' : 'work-check');
    status.textContent = ready ? 'Ready for offline use. Keep a separate backup of your projects.' :
      save ? 'Could not finish. Check your connection and available storage, then try again.' :
      'Offline setup is incomplete.';
  } catch {
    ready = false;
    status.textContent = 'Offline setup unavailable. Reload and try again.';
  } finally { working = false; draw(); }
}
prepare.onclick = () => check(true);
for (const event of ['online','offline']) addEventListener(event, draw);
navigator.serviceWorker?.addEventListener('controllerchange', () => check());
addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  promptEvent = event;
  install.hidden = false;
});
install.onclick = async () => {
  const event = promptEvent;
  promptEvent = null;
  install.hidden = true;
  try { await event.prompt(); }
  catch { status.textContent = 'Use the install option in your browser menu.'; }
};
function installed() {
  install.hidden = true;
  get('install-help').textContent = 'ClassroomOS is installed. Prepare offline access in the installed app too.';
}
addEventListener('appinstalled', installed);
if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) installed();
draw();
check();
