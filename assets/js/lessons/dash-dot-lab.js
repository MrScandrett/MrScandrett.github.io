(() => {
  'use strict';

  const $ = id => document.getElementById('dd-' + id);
  const storageKey = 'classroomos.dash-dot.v1';
  const uuid = short => 'af23' + short + '-879d-6186-1f49-deca0e85d9c1';
  const serviceId = uuid('7777');
  const canPair = window.isSecureContext && typeof navigator.bluetooth?.requestDevice === 'function';
  const windows = /Windows/.test(navigator.userAgent);
  const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!canPair) {
    $('link').textContent = appleMobile
      ? 'Simulator ready. iPads can\'t reach the robot over Bluetooth: build and test here, then run it at the robot station.'
      : 'Simulator ready. For Bluetooth, open this lab in desktop Chrome or Edge over HTTPS or localhost.';
    $('ipad-app').hidden = !appleMobile;
  }
  const maxSteps = 32;
  const commands = {
    forward: { label: 'Drive forward', motion: true, value: 12, min: 3, max: 24, step: 1, unit: 'cm' },
    slow: { label: 'Slow forward', motion: true, value: 12, min: 3, max: 24, step: 1, unit: 'cm' },
    reverse: { label: 'Drive backward', motion: true, value: 12, min: 3, max: 24, step: 1, unit: 'cm' },
    left: { label: 'Turn left', motion: true, value: 90, min: 15, max: 180, step: 15, unit: '°' },
    right: { label: 'Turn right', motion: true, value: 90, min: 15, max: 180, step: 15, unit: '°' },
    color: { label: 'Accent color', value: '#58deff' },
    eye: { label: 'Eye brightness', value: 100, min: 0, max: 100, step: 1, unit: '%' },
    sound: { label: 'Birthday sound' },
    wait: { label: 'Wait', value: .5, min: .1, max: 5, step: .1, unit: 'sec' }
  };
  const starters = {
    hello: { label: 'Hello, robot', repeat: 1, steps: [['color', '#a078ff'], ['eye', 100], ['sound']] },
    delivery: { label: 'Delivery route', motion: true, repeat: 1, steps: [['forward', 19], ['right', 90], ['forward', 13], ['color', '#52eba0']] },
    square: { label: 'Square loop', motion: true, repeat: 4, steps: [['forward', 11], ['right', 90]] },
    blink: { label: 'Blink signal', repeat: 2, steps: [['eye', 0], ['wait', .4], ['eye', 100], ['wait', .4]] }
  };

  function starter(name) {
    const { repeat, steps } = starters[name];
    return { repeat, steps: steps.map(([type, value]) => ({ type, value })) };
  }

  const projects = { dash: starter('delivery'), dot: starter('blink') };
  let robot = 'dash';
  let roaming = false;
  let arcade = false;
  let playing = false;
  let score = 0;
  let pattern = [];
  let answer = 0;
  let gameVersion = 0;
  let listening = false;
  const stars = [[30, 60], [30, 35], [55, 35]];
  const signals = [['Ocean', '#40c9ff'], ['Sun', '#ffd55e'], ['Berry', '#f982ad']];
  let heldDirection;
  let device;
  let writeCommand;
  let connecting = false;
  let activeRun;
  let pose;
  let audio;
  let attachment = 'drive';
  let steerMode = 'robot';
  let speedPct = 65;
  let hue = 192;
  let selectedSlot = 1;
  const customClips = new Map();
  let micRecording;
  let micStream;
  let micTimeout;
  let micGeneration = 0;
  let gamepadIndex = null;
  let gamepadNeedsNeutral = true;
  let lastHeadStick = [0, 0];
  let drivePointerId = null;
  let headPointerId = null;
  const driveVec = { x: 0, y: 0 };
  const heldKeys = new Set();
  let joyRaf = 0;
  let lastFrameTime = 0;
  let readoutMs = 0;
  let lastBleDriveMs = 0;
  let lastBleHeadMs = 0;
  let lastBleColorMs = 0;
  let bleQueue = Promise.resolve();
  let bubbleTimer = 0;
  let ballRaf = 0;
  let wiggleTimer = 0;

  function normalize(type, value) {
    const command = commands[type];
    if (type === 'color') return /^#[0-9a-f]{6}$/i.test(value) ? value : command.value;
    if (!command.unit) return undefined;
    if (value === '' || !Number.isFinite(Number(value))) return command.value;
    const clamped = Math.max(command.min, Math.min(command.max, Number(value)));
    return Number((command.min + Math.round((clamped - command.min) / command.step) * command.step).toFixed(2));
  }

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    for (const model of ['dash', 'dot']) {
      const project = saved?.[model];
      if (!Array.isArray(project?.steps)) continue;
      projects[model] = {
        repeat: /^[1-8]$/.test(project.repeat) ? Number(project.repeat) : 1,
        steps: project.steps.slice(0, maxSteps)
          .filter(step => Object.hasOwn(commands, step?.type) && (model === 'dash' || !commands[step.type].motion))
          .map(({ type, value }) => ({ type, value: normalize(type, value) }))
      };
    }
  } catch {
    // Storage can be unavailable in private or managed browsing sessions.
  }

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(projects)); } catch { /* The editor still works. */ }
  }

  function refreshControls() {
    const busy = Boolean(activeRun);
    const connected = Boolean(writeCommand);
    $('robot').disabled = busy || connecting || connected;
    $('connect').disabled = !canPair || connecting || busy;
    $('connect').textContent = connected ? 'Disconnect' : 'Connect a real ' + (robot === 'dash' ? 'Dash' : 'Dot');
    $('sim').disabled = busy || !projects[robot].steps.length;
    $('run').disabled = busy || !connected || !projects[robot].steps.length;
    $('stop').disabled = !busy || activeRun.signal.aborted;
    $('reset').disabled = busy;
    $('reset').hidden = arcade;
    const driveView = roaming && !arcade;
    const armSlot = $(driveView ? 'drive-arm-slot' : 'program-arm-slot');
    if ($('arm-label').parentElement !== armSlot) armSlot.append($('arm-label'));
    $('arm-label').hidden = robot !== 'dash' || !connected ||
      (roaming && $('roam-target').value !== 'live');
    $('drive-arm-slot').hidden = !driveView || $('arm-label').hidden;
    $('arm').disabled = busy;
    for (const block of $('palette').children) block.disabled = busy || projects[robot].steps.length >= maxSteps;
    for (const id of ['hardware-mode', 'game-mode', 'game', 'start-game']) $(id).disabled = busy;
    if (arcade) $('connect').disabled = true;
    for (const id of ['repeat', 'starter', 'load', 'clear']) $(id).disabled = busy;
    $('import').disabled = busy || robot !== 'dash';
    $('steps').inert = busy;
    for (const id of ['program-mode', 'roam-mode', 'roam-target', 'go-back', 'go-mic', 'go-hue', 'go-speed']) {
      $(id).disabled = busy;
    }
    const dotLock = robot !== 'dash';
    $('gamepad').disabled = dotLock || busy;
    $('roam-panel').dataset.robot = robot;
    $('joy-drive').classList.toggle('is-disabled', dotLock || busy);
    $('joy-drive').setAttribute('aria-disabled', String(dotLock || busy));
    $('go-speed').disabled = busy || dotLock;
    for (const button of $('roam-panel').querySelectorAll('[data-attachment], [data-steer]')) {
      button.disabled = busy || dotLock;
    }
    for (const button of $('roam-panel').querySelectorAll('[data-emote], [data-eye-pattern], [data-sound-slot], [data-quick]')) {
      button.disabled = busy || (dotLock && attachment !== 'drive');
    }
    $('roam-target').options[1].disabled = !connected;
    $('sim').hidden = roaming;
    $('run').hidden = roaming;
    $('dot-help').hidden = robot === 'dash';
  }

  function rowButton(label, glyph, disabled, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = glyph;
    button.setAttribute('aria-label', label);
    button.title = label;
    button.disabled = disabled;
    button.addEventListener('click', action);
    return button;
  }

  function renderSteps(focusIndex, focusAction) {
    const project = projects[robot];
    $('repeat').value = project.repeat;
    $('steps').replaceChildren();
    project.steps.forEach((step, index) => {
      const config = commands[step.type];
      const item = document.createElement('li');
      item.dataset.command = step.type;
      const row = document.createElement('div');
      row.className = 'dd-row';
      const label = document.createElement('label');
      label.textContent = config.label;
      row.append(label);
      if (config.value !== undefined) {
        const input = document.createElement('input');
        input.type = config.unit ? 'number' : 'color';
        if (config.unit) {
          input.min = config.min;
          input.max = config.max;
          input.step = config.step;
        }
        input.value = step.value;
        input.setAttribute('aria-label', config.unit ? config.label + ' (' + config.unit + ')' : config.label);
        input.addEventListener('change', () => {
          step.value = normalize(step.type, input.value);
          input.value = step.value;
          save();
        });
        label.append(' ', input, config.unit ? ' ' + config.unit : '');
      }
      function move(offset) {
        const next = index + offset;
        [project.steps[index], project.steps[next]] = [project.steps[next], project.steps[index]];
        renderSteps(next, offset < 0 ? 0 : 1);
      }
      row.append(
        rowButton('Move step ' + (index + 1) + ' up', '↑', index === 0, () => move(-1)),
        rowButton('Move step ' + (index + 1) + ' down', '↓', index === project.steps.length - 1, () => move(1)),
        rowButton('Remove step ' + (index + 1), '×', false, () => {
          project.steps.splice(index, 1);
          renderSteps(Math.min(index, project.steps.length - 1), 2);
        })
      );
      item.append(row);
      $('steps').append(item);
    });
    if (focusIndex !== undefined) {
      const item = $('steps').children[focusIndex];
      const preferred = item?.querySelectorAll('button')[focusAction];
      (preferred && !preferred.disabled ? preferred : item?.querySelector('button:not(:disabled)') || $('palette').firstElementChild).focus();
    }
    save();
    refreshControls();
  }

  function selectOptions(select, entries) {
    select.replaceChildren(...Object.entries(entries)
      .filter(([, entry]) => robot === 'dash' || !entry.motion)
      .map(([value, entry]) => new Option(entry.label, value)));
  }

  const eyeMasks = { all: 0x0fff, smile: 0x01f0, sparkle: 0x0aaa, off: 0x0000 };

  function renderEyeRing(group, mask, radius, innerRadius) {
    if (!group) return;
    const ns = 'http://www.w3.org/2000/svg';
    const cx = Number(group.dataset.cx || 16);
    const cy = Number(group.dataset.cy || 16);
    if (!group.childElementCount) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const line = document.createElementNS(ns, 'line');
        line.setAttribute('x1', (cx + Math.cos(a) * innerRadius).toFixed(2));
        line.setAttribute('y1', (cy + Math.sin(a) * innerRadius).toFixed(2));
        line.setAttribute('x2', (cx + Math.cos(a) * radius).toFixed(2));
        line.setAttribute('y2', (cy + Math.sin(a) * radius).toFixed(2));
        group.append(line);
      }
    }
    [...group.children].forEach((line, i) => {
      const lit = Boolean(mask & (1 << i));
      line.setAttribute('opacity', lit ? '1' : '0.06');
    });
  }

  function paint() {
    const bot = $('bot');
    bot.style.left = pose.x + '%';
    bot.style.top = pose.y + '%';
    bot.style.setProperty('--heading', pose.heading + 'deg');
    bot.style.setProperty('--lamp', pose.color);
    bot.style.setProperty('--eye', pose.eye / 100);
    bot.style.setProperty('--head-x', (pose.headPan / 90 * 5).toFixed(2) + 'px');
    bot.style.setProperty('--head-y', (-pose.headTilt / 20 * 4).toFixed(2) + 'px');
    bot.dataset.eyePattern = pose.eyePattern || 'all';
    bot.dataset.gripper = attachment === 'gripper' ? (pose.gripper === 'closed' ? 'closed' : 'open') : 'none';

    const avatarHead = $('go-avatar-head');
    if (avatarHead) {
      const px = (pose.headPan / 90 * 4.5).toFixed(2);
      const py = (-pose.headTilt / 20 * 3.5).toFixed(2);
      avatarHead.setAttribute('transform', `translate(${px} ${py})`);
    }
    for (const el of document.querySelectorAll('.dd-go-led-fill')) {
      el.setAttribute('fill', pose.color);
    }
    const avatarEye = $('go-avatar-eye');
    if (avatarEye) {
      avatarEye.dataset.cx = '30';
      avatarEye.dataset.cy = '22';
      const mask = pose.eye === 0 ? 0x0000 : (eyeMasks[pose.eyePattern] ?? 0x0fff);
      renderEyeRing(avatarEye, mask, 9.2, 6.2);
    }
  }

  function resetMat() {
    if (ballRaf) {
      cancelAnimationFrame(ballRaf);
      ballRaf = 0;
    }
    if ($('ball')) $('ball').hidden = true;
    if ($('bot-bubble')) $('bot-bubble').hidden = true;
    pose = {
      x: robot === 'dash' ? 30 : 50,
      y: robot === 'dash' ? 82 : 50,
      heading: 0,
      eye: 100,
      color: '#58deff',
      headPan: 0,
      headTilt: 0,
      eyePattern: 'all',
      gripper: attachment === 'gripper' ? 'open' : 'none',
      ballLoaded: false
    };
    $('bot').dataset.robot = robot;
    $('gridlines').dataset.robot = robot;
    $('track').replaceChildren();
    syncHeadKnob();
    paint();
  }

  function switchRobot() {
    robot = $('robot').value;
    selectOptions($('starter'), starters);
    $('starter').value = robot === 'dash' ? 'delivery' : 'blink';
    $('palette').replaceChildren();
    for (const [type, config] of Object.entries(commands)) {
      if (robot !== 'dash' && config.motion) continue;
      const block = rowButton('Add ' + config.label, config.label, false, () => insertBlock(type));
      block.dataset.command = type;
      block.draggable = true;
      block.addEventListener('dragstart', event => event.dataTransfer.setData('application/x-dash-block', type));
      $('palette').append(block);
    }
    $('game').options[0].disabled = robot !== 'dash';
    if (robot !== 'dash') $('game').value = 'echo';
    resetGame();
    renderSteps();
    resetMat();
    $('progress').textContent = robot === 'dash' ? 'Ready. Dash starts facing the top of the mat.' : 'Ready. Dot stays in place.';
  }

  function setMode(freeRoam, game = false, hardware = false) {
    if (!freeRoam || game || hardware) {
      stopContinuousDrive();
      stopMic();
    }
    $('hardware').hidden = !hardware;
    document.querySelector('.dd-grid').hidden = hardware;
    $('hardware-mode').setAttribute('aria-pressed', String(hardware));
    if (!hardware) $('hardware').dispatchEvent(new Event('leave'));

    if (arcade || game) resetGame();
    arcade = game;
    $('game-mode').setAttribute('aria-pressed', String(game));
    $('arcade').hidden = !game;
    roaming = freeRoam;
    $('program-mode').setAttribute('aria-pressed', String(!roaming && !hardware));
    $('roam-mode').setAttribute('aria-pressed', String(roaming && !game));
    $('program-panel').hidden = roaming;
    $('roam-panel').hidden = !roaming || game;
    document.querySelector('.dd-grid').dataset.mode = (roaming && !game) ? 'roam' : (game ? 'arcade' : 'program');
    $('progress').textContent = roaming ? 'Free Roam ready.' : 'Program ready.';
    refreshControls();
    if (freeRoam && !game && !hardware) activateGamepad();
  }

  $('hardware-mode').onclick = () => setMode(false, false, true);
  $('program-mode').addEventListener('click', () => setMode(false));
  $('roam-mode').addEventListener('click', () => setMode(true));
  $('go-back').addEventListener('click', () => setMode(false));
  $('roam-target').addEventListener('change', () => {
    if (lastBleDriveMs && writeCommand && $('roam-target').value === 'sim') {
      const write = writeCommand;
      bleQueue = bleQueue.then(() => write(Uint8Array.from(stopMotors))).catch(() => {});
    }
    stopContinuousDrive();
    lastBleDriveMs = 0;
    $('arm').checked = false;
    refreshControls();
    activateGamepad();
  });
  $('robot').addEventListener('change', switchRobot);
  $('repeat').addEventListener('change', () => {
    projects[robot].repeat = Number($('repeat').value);
    save();
  });
  $('import').onclick = () => $('file').click();
  $('file').onchange = async () => {
    const file = $('file').files[0];
    $('file').value = '';
    if (!file) return;
    try {
      if (file.size > 16000) throw Error();
      const data = JSON.parse(await file.text());
      if (data.model !== 'dash' || data.version !== 1 || data.repeat !== 1 ||
          !Array.isArray(data.steps) || !data.steps.length || data.steps.length > maxSteps) throw Error();
      const steps = data.steps.map(({type,value}) => {
        if (!['forward','slow','reverse','left','right','wait'].includes(type) ||
            !Number.isFinite(value) || normalize(type,value) !== value) throw Error();
        return {type,value};
      });
      if (robot !== 'dash' || activeRun || $('import').disabled) return;
      if (projects.dash.steps.length && !confirm('Replace your saved Dash sequence with these ' + steps.length + ' Academy steps?')) return;
      $('arm').checked = false;
      projects.dash = {repeat:1,steps};
      renderSteps();
      $('progress').textContent = 'Academy route loaded. Run in the simulator first.';
    } catch {
      $('progress').textContent = 'Choose a valid Dash Academy JSON file with up to 32 steps.';
    }
  };
  $('load').addEventListener('click', () => {
    projects[robot] = starter($('starter').value);
    renderSteps();
  });
  $('clear').addEventListener('click', () => {
    projects[robot].steps = [];
    renderSteps();
  });
  function insertBlock(type, index = projects[robot].steps.length) {
    const steps = projects[robot].steps;
    if (activeRun || steps.length >= maxSteps || !Object.hasOwn(commands, type) || (commands[type].motion && robot !== 'dash')) return;
    steps.splice(index, 0, { type, value: commands[type].value });
    renderSteps();
    $('steps').children[index].scrollIntoView({block:'nearest'});
  }
  $('steps').addEventListener('dragover', event => event.preventDefault());
  $('steps').addEventListener('drop', event => {
    event.preventDefault();
    const target = event.target.closest('li');
    insertBlock(event.dataTransfer.getData('application/x-dash-block'), target ? [...$('steps').children].indexOf(target) : undefined);
  });

  function resetGame() {
    ++gameVersion;
    playing = listening = false;
    score = answer = 0;
    pattern = [];
    $('star').hidden = true;
    $('game-controls').replaceChildren();
    $('game-controls').inert = false;
    $('score').textContent = '';
    $('rules').textContent = $('game').value === 'stars' ? 'Collect three stars. Use the arrows to drive and turn Dash.' : 'Watch the robot flash, then tap the colors back in order. Complete five rounds.';
    $('start-game').textContent = 'Start game';
    if (pose) resetMat();
  }
  function placeStar() {
    const [x,y] = stars[score];
    Object.assign($('star').style,{left:x+'%',top:y+'%'});
    $('star').hidden = false;
  }
  async function echoRound() {
    const version = gameVersion;
    pattern.push(Math.floor(Math.random()*signals.length));
    answer = 0;
    listening = false;
    $('game-controls').inert = true;
    for (const index of pattern) {
      $('score').textContent = 'Watch…';
      await new Promise(resolve => setTimeout(resolve,350));
      if (version !== gameVersion) return;
      pose.color = signals[index][1];
      paint();
      $('score').textContent = signals[index][0];
      await new Promise(resolve => setTimeout(resolve,700));
      if (version !== gameVersion) return;
      pose.color = '#58deff';
      paint();
    }
    listening = true;
    $('game-controls').inert = false;
    $('score').textContent = 'Your turn · Round ' + pattern.length + ' of 5';
  }
  function echoTap(index) {
    if (!playing || !listening) return;
    if (pattern[answer++] !== index) {
      playing = false;
      $('score').textContent = 'Sequence ended. Rounds completed: ' + (pattern.length - 1);
    } else if (answer === pattern.length) {
      if (pattern.length < 5) echoRound();
      else { playing = false; $('score').textContent = 'Perfect recall! All five rounds complete.'; }
    }
  }
  $('game-mode').onclick = () => setMode(true,true);
  $('game').onchange = resetGame;
  $('start-game').onclick = () => {
    resetGame();
    playing = true;
    $('game-controls').inert = false;
    $('start-game').textContent = 'Restart game';
    if ($('game').value === 'stars') {
      placeStar();
      $('score').textContent = 'Stars collected: 0 / 3';
      for (const key of ['left','forward','reverse','right']) {
        $('game-controls').append(rowButton(commands[key].label, commands[key].label, false, () => drive(key)));
      }
    } else {
      signals.forEach(([name,color],i) => {
        const button = rowButton(name,name,false,() => echoTap(i));
        button.style.borderColor = color;
        $('game-controls').append(button);
      });
      echoRound();
    }
  };
  $('reset').addEventListener('click', () => {
    resetMat();
    $('progress').textContent = 'Practice mat reset.';
  });

  function disconnected(event) {
    if (event.target !== device) return;
    writeCommand = undefined;
    device = undefined;
    $('arm').checked = false;
    $('roam-target').value = 'sim';
    stopContinuousDrive();
    if (activeRun?.live) activeRun.abort();
    $('link').textContent = 'Bluetooth disconnected. Reconnect to run on the robot.';
    refreshControls();
  }

  // Web Bluetooth on macOS can hang on connect, discovery or a write when the
  // robot is busy or half-asleep, which used to leave every control disabled.
  function withTimeout(promise, ms, what) {
    let timer;
    return Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new DOMException(what + ' timed out', 'TimeoutError')), ms);
      })
    ]).finally(() => clearTimeout(timer));
  }

  async function openCommandChannel(picked) {
    const server = await withTimeout(picked.gatt.connect(), 10000, 'Bluetooth connect');
    const service = await withTimeout(server.getPrimaryService(serviceId), 6000, 'Finding the robot service');
    const characteristic = await withTimeout(service.getCharacteristic(uuid('0002')), 6000, 'Finding the command channel');
    let isDash = null;
    try {
      // Dash exposes the wheel/head sensor characteristic; Dot does not.
      await withTimeout(service.getCharacteristic(uuid('0006')), 3000, 'Reading the robot type');
      isDash = true;
    } catch (error) {
      if (error.name === 'NotFoundError') isDash = false;
    }
    if (!picked.gatt.connected) throw new Error('Bluetooth disconnected during setup.');
    let write;
    if (characteristic.properties.writeWithoutResponse && typeof characteristic.writeValueWithoutResponse === 'function') {
      write = packet => characteristic.writeValueWithoutResponse(packet);
    } else if (characteristic.properties.write && typeof characteristic.writeValueWithResponse === 'function') {
      write = packet => characteristic.writeValueWithResponse(packet);
    } else if ((characteristic.properties.write || characteristic.properties.writeWithoutResponse) &&
        typeof characteristic.writeValue === 'function') {
      write = packet => characteristic.writeValue(packet);
    } else {
      throw new Error('The selected robot did not expose a writable command channel.');
    }
    return { write: packet => withTimeout(write(packet), 3000, 'Bluetooth command'), isDash };
  }

  $('connect').addEventListener('click', async () => {
    if (writeCommand) {
      device.gatt.disconnect();
      return;
    }
    if (connecting) return;
    if (!isSecureContext || !navigator.bluetooth) {
      $('link').textContent = 'Bluetooth is unavailable here. Open in desktop Chrome or Edge over HTTPS or localhost.';
      return;
    }
    connecting = true;
    refreshControls();
    $('link').textContent = 'Choose your robot in the Bluetooth picker.';
    let picked;
    try {
      if (typeof navigator.bluetooth.getAvailability === 'function' && !(await navigator.bluetooth.getAvailability())) {
        throw Object.assign(new Error('No Bluetooth adapter is on'), { name: 'NoAdapter' });
      }
      picked = await navigator.bluetooth.requestDevice({ filters: [{ services: [serviceId] }] });
      let channel;
      let lastError;
      for (let attempt = 1; attempt <= 3 && !channel; attempt++) {
        $('link').textContent = 'Connecting to ' + (picked.name || 'robot') + (attempt > 1 ? ' · try ' + attempt + ' of 3' : '') + '…';
        try {
          channel = await openCommandChannel(picked);
        } catch (error) {
          lastError = error;
          if (picked.gatt.connected) picked.gatt.disconnect();
          if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 800));
        }
      }
      if (!channel) throw lastError;
      device = picked;
      writeCommand = channel.write;
      bleQueue = Promise.resolve();
      device.addEventListener('gattserverdisconnected', disconnected, { once: true });
      const chosen = $('robot').selectedOptions[0].text;
      const actual = channel.isDash === true ? 'Dash' : channel.isDash === false ? 'Dot' : null;
      $('link').textContent = 'Connected to ' + (device.name || chosen) + ' · Bluetooth LE' +
        (actual && actual.toLowerCase() !== robot ? ' · This looks like ' + actual + '; switch Robot to ' + actual + ' for the right blocks.' : '');
    } catch (error) {
      device = undefined;
      writeCommand = undefined;
      if (picked?.gatt?.connected) picked.gatt.disconnect();
      const detail = error?.message ? ' (' + error.message + ')' : '';
      const windowsTip = windows
        ? ' On Windows: if the robot is listed under Settings → Bluetooth & devices, remove it there (Chrome connects on its own), and make sure this PC has Bluetooth 4.0 (LE).'
        : '';
      $('link').textContent = error?.name === 'NoAdapter'
        ? 'This computer has no Bluetooth turned on. Turn Bluetooth on' + (windows ? ' in Settings → Bluetooth & devices, or plug in a Bluetooth 4.0 (LE) USB adapter' : '') + ', then try again.'
        : error?.name === 'NotFoundError' && !picked
        ? 'No robot selected. Check that it is switched on, Bluetooth is on, and the Wonder app is closed on nearby tablets.' + windowsTip
        : 'Could not connect to ' + (picked?.name || 'the robot') + detail + '. Turn the robot off and on, close the Wonder/Blockly apps on nearby tablets, then try again.' + windowsTip;
    } finally {
      connecting = false;
      refreshControls();
    }
  });

  function delay(ms, signal) {
    signal.throwIfAborted();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', cancel);
        resolve();
      }, ms);
      function cancel() {
        clearTimeout(timer);
        reject(signal.reason);
      }
      signal.addEventListener('abort', cancel, { once: true });
    });
  }

  const stopMotors = [0x02, 0, 0, 0];

  function motionFor(step) {
    const turn = step.type === 'left' || step.type === 'right';
    const direction = step.type === 'left' || step.type === 'reverse' ? -1 : 1;
    return {
      cm: turn ? 0 : direction * step.value,
      degrees: turn ? direction * step.value : 0,
      ms: Math.max(250, Math.round(step.value / (turn ? 90 : step.type === 'slow' ? 6 : 12) * 1000))
    };
  }

  // Relative measured pose (mode 2) includes its own duration on the robot.
  // Wire coordinates use millimeters forward and centiradians counterclockwise.
  function posePacket({ cm, degrees, ms }) {
    const forward = Math.round(cm * 10);
    const angle = Math.round(-degrees * Math.PI / 180 * 100);
    return [
      0x23, forward & 255, 0, angle & 255, ms >> 8, ms & 255,
      ((forward >> 8) & 63) | ((angle >> 2) & 192),
      (angle >> 4) & 192,
      0x80
    ];
  }

  async function animateMotion(motion, signal) {
    const start = performance.now();
    const origin = { ...pose };
    const angle = origin.heading * Math.PI / 180;
    const mat = $('gridlines');
    const verticalScale = 28;
    const horizontalScale = verticalScale * mat.clientHeight / (mat.clientWidth || 440);
    do {
      const elapsed = Math.min(motion.ms, performance.now() - start);
      const fraction = elapsed / motion.ms;
      const distance = motion.cm / 12 * fraction;
      pose.x = Math.max(5, Math.min(95, origin.x + Math.sin(angle) * distance * horizontalScale));
      pose.y = Math.max(9, Math.min(91, origin.y - Math.cos(angle) * distance * verticalScale));
      if (arcade && playing && $('game').value === 'stars' && Math.hypot(pose.x-stars[score][0], pose.y-stars[score][1]) < 6) {
        score++;
        $('score').textContent = 'Stars collected: ' + score + ' / 3';
        if (score === stars.length) {
          playing = false;
          heldDirection = undefined;
          $('star').hidden = true;
          $('score').textContent = 'Mission complete! All three stars collected.';
        } else placeStar();
      }
      pose.heading = origin.heading + motion.degrees * fraction;
      paint();
      if (motion.cm && Math.hypot(pose.x - origin.x, pose.y - origin.y) > 1) {
        const trail = $('track');
        const last = trail.lastElementChild;
        if (!last || Math.hypot(pose.x - parseFloat(last.style.left), pose.y - parseFloat(last.style.top)) > 1.4) {
          const point = document.createElement('span');
          point.className = 'dd-dot';
          point.style.left = pose.x + '%';
          point.style.top = pose.y + '%';
          trail.append(point);
          if (trail.childElementCount > 500) trail.firstElementChild.remove();
        }
      }
      if (elapsed >= motion.ms) return;
      await delay(25, signal);
    } while (!signal.aborted);
  }

  function previewSound() {
    if (!audio || audio.state !== 'running') return;
    const notes = [262, 262, 294, 262, 349, 330];
    const now = audio.currentTime;
    notes.forEach((frequency, index) => {
      const oscillator = audio.createOscillator();
      const envelope = audio.createGain();
      const start = now + index * .14;
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(.07, start);
      envelope.gain.exponentialRampToValueAtTime(.001, start + .12);
      oscillator.connect(envelope).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + .13);
    });
  }

  async function execute(step, send, signal) {
    if (commands[step.type].motion) {
      const motion = motionFor(step);
      if (send) {
        await send(posePacket(motion));
        await delay(motion.ms + 100, signal);
      } else {
        await animateMotion(motion, signal);
      }
    } else if (step.type === 'wait') {
      await delay(step.value * 1000, signal);
    } else if (step.type === 'color') {
      pose.color = step.value;
      if (send) {
        const rgb = step.value.slice(1).match(/../g).map(channel => parseInt(channel, 16));
        for (const light of [0x0b, 0x0c]) {
          signal.throwIfAborted();
          await send([light, ...rgb]);
        }
      }
    } else if (step.type === 'eye') {
      pose.eye = step.value;
      if (send) await send([8, Math.round(step.value * 255 / 100)]);
    } else if (step.type === 'sound') {
      if (send) await send([24, ...new TextEncoder().encode('SYSTBIRTHDAY')]);
      else previewSound();
      await delay(900, signal);
    }
    paint();
    if (step.type === 'color' || step.type === 'eye') await delay(180, signal);
  }

  async function run(live) {
    const project = structuredClone(projects[robot]);
    if (activeRun || !project.steps.length || (live && !writeCommand)) return;
    const usesMotors = project.steps.some(step => commands[step.type].motion);
    if (live && usesMotors && !$('arm').checked) {
      $('progress').textContent = 'Confirm Dash is in a clear floor area before running a move.';
      $('arm').focus();
      return;
    }
    if (!live && project.steps.some(step => step.type === 'sound') && window.AudioContext) {
      audio ||= new AudioContext();
      audio.resume().catch(() => {});
    }
    const controller = new AbortController();
    controller.live = live;
    activeRun = controller;
    const { signal } = controller;
    const writer = live ? writeCommand : null;
    const send = writer ? packet => writer(Uint8Array.from(packet)) : null;
    resetMat();
    refreshControls();
    let message = '';
    let current;
    try {
      for (let lap = 1; lap <= project.repeat; lap++) {
        for (const [index, step] of project.steps.entries()) {
          signal.throwIfAborted();
          current?.removeAttribute('aria-current');
          current = $('steps').children[index];
          if (current) {
            current.setAttribute('aria-current', 'step');
            const list = $('steps');
            const rowBox = current.getBoundingClientRect();
            const listBox = list.getBoundingClientRect();
            if (rowBox.bottom > listBox.bottom || rowBox.top < listBox.top) {
              list.scrollTop += rowBox.top - listBox.top;
            }
          }
          $('progress').textContent = (live ? 'Robot' : 'Simulator') + ' · Repeat ' + lap + '/' + project.repeat + ' · Step ' + (index + 1) + ' · ' + commands[step.type].label;
          await execute(step, send, signal);
        }
      }
      message = live ? 'Sent the full program to the robot.' : 'Simulation complete.';
    } catch {
      message = signal.aborted ? 'Program stopped.' : 'Bluetooth command failed. Check the robot and reconnect.';
    } finally {
      if (send && usesMotors) {
        try {
          await send(stopMotors);
        } catch {
          message = 'Motor stop could not be confirmed. If Dash is moving, use its power button.';
        }
        $('arm').checked = false;
      }
      current?.removeAttribute('aria-current');
      $('progress').textContent = message;
      activeRun = undefined;
      refreshControls();
    }
  }

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function queueBle(packet) {
    if (!writeCommand || $('roam-target').value !== 'live' || arcade) return Promise.resolve();
    const bytes = Uint8Array.from(packet);
    bleQueue = bleQueue.then(() => writeCommand(bytes)).catch(() => {
      if (roaming && $('roam-target').value === 'live') {
        $('progress').textContent = 'Bluetooth command failed. Check the robot and reconnect.';
      }
    });
    return bleQueue;
  }

  function drivePacket(linear, angular) {
    const lin = Math.round(clamp(linear, -600, 600));
    const ang = Math.round(clamp(angular, -600, 600));
    return [0x02, lin & 0xff, ang & 0xff, ((lin & 0x700) >> 8) | ((ang & 0x700) >> 5)];
  }

  function headYawPacket(deg) {
    return [0x06, Math.round(clamp(deg, -53, 53)) & 0xff];
  }

  function headPitchPacket(deg) {
    return [0x07, Math.round(clamp(deg, -5, 10)) & 0xff];
  }

  function eyePatternPacket(mask) {
    return [0x09, (mask >> 8) & 0x0f, mask & 0xff];
  }

  function sendBleColor(hex) {
    const now = performance.now();
    if (now - lastBleColorMs < 85) return;
    lastBleColorMs = now;
    const rgb = hex.slice(1).match(/../g).map(channel => parseInt(channel, 16));
    queueBle([0x03, ...rgb]);
    queueBle([0x0b, ...rgb]);
    queueBle([0x0c, ...rgb]);
  }

  function hslToHex(h, s = 100, l = 54) {
    const hueDeg = ((h % 360) + 360) % 360;
    const sat = s / 100;
    const light = l / 100;
    const a = sat * Math.min(light, 1 - light);
    const channel = n => {
      const k = (n + hueDeg / 30) % 12;
      const color = light - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * color).toString(16).padStart(2, '0');
    };
    return '#' + channel(0) + channel(8) + channel(4);
  }

  function ensureAudio() {
    if (!window.AudioContext) return null;
    audio ||= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    return audio;
  }

  function playSynth(notes, wave = 'sine') {
    const ctx = ensureAudio();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    notes.forEach(([freq, offset, dur = .12, gain = .07]) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const start = now + offset;
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, start);
      env.gain.setValueAtTime(gain, start);
      env.gain.exponentialRampToValueAtTime(.001, start + dur);
      osc.connect(env).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + .01);
    });
  }

  function showBubble(text) {
    const bubble = $('bot-bubble');
    if (!bubble || !pose) return;
    bubble.textContent = text;
    bubble.style.left = pose.x + '%';
    bubble.style.top = pose.y + '%';
    bubble.hidden = false;
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => { bubble.hidden = true; }, 1300);
  }

  function syncColorUI() {
    const pct = clamp(1 - hue / 360, 0, 1);
    const hex = hslToHex(hue);
    $('go-hue').value = String(Math.round(hue));
    $('go-color-knob').style.top = (pct * 100).toFixed(1) + '%';
    $('go-color-knob').style.background = hex;
    if (pose) {
      pose.color = hex;
      paint();
    }
  }

  function syncSpeedUI() {
    const pct = (100 - speedPct) / 80;
    const needleDeg = ((speedPct - 20) / 80) * 220 - 110;
    $('go-speed').value = String(Math.round(speedPct));
    $('go-speed-knob').style.top = (pct * 100).toFixed(1) + '%';
    $('go-speed-knob').style.setProperty('--needle', needleDeg.toFixed(1) + 'deg');
  }

  function syncDriveKnob(nx = 0, ny = 0) {
    const pad = $('joy-drive');
    const knob = $('joy-drive-knob');
    if (!pad || !knob) return;
    const maxR = (pad.clientWidth || 160) * 0.31;
    knob.style.setProperty('--kx', (nx * maxR).toFixed(1) + 'px');
    knob.style.setProperty('--ky', (ny * maxR).toFixed(1) + 'px');
  }

  function syncHeadKnob() {
    const pad = $('joy-head');
    const knob = $('joy-head-knob');
    if (!pad || !knob || !pose) return;
    const maxR = (pad.clientWidth || 160) * 0.3;
    const nx = pose.headPan / 90;
    const ny = pose.headTilt >= 0 ? -pose.headTilt / 20 : -pose.headTilt / 10;
    knob.style.setProperty('--kx', (nx * maxR).toFixed(1) + 'px');
    knob.style.setProperty('--ky', (ny * maxR).toFixed(1) + 'px');
  }

  // Populate the 12-LED rings on the 4 eye pattern buttons once.
  for (const button of document.querySelectorAll('.dd-go-eye-arc button')) {
    const mask = eyeMasks[button.dataset.eyePattern] ?? 0x0fff;
    renderEyeRing(button.querySelector('.dd-eye-ticks'), mask, 10.2, 7.6);
  }

  $('arm').addEventListener('change', () => {
    if (!roaming || arcade) return;
    gamepadNeedsNeutral = true;
    if ($('arm').checked) $('joy-drive').focus({ preventScroll: true });
    else {
      stopContinuousDrive();
      activateGamepad();
    }
  });

  function isLiveMotionArmed() {
    if ($('roam-target').value !== 'live') return true;
    if (!writeCommand) return false;
    if (!$('arm').checked) {
      $('progress').textContent = 'Confirm Dash is in a clear floor area before driving.';
      $('arm').focus();
      return false;
    }
    return true;
  }

  function stopContinuousDrive() {
    gamepadIndex = null;
    $('gamepad').setAttribute('aria-pressed', 'false');
    $('gamepad').textContent = 'Use gamepad';
    drivePointerId = null;
    heldKeys.clear();
    driveVec.x = 0;
    driveVec.y = 0;
    if (joyRaf) {
      cancelAnimationFrame(joyRaf);
      joyRaf = 0;
    }
    syncDriveKnob(0, 0);
    driveReadout('none', { x: 0, y: 0 }, 'stopped', true);
    if ($('roam-target').value === 'live' && writeCommand) {
      queueBle(stopMotors);
    }
  }

  function keyDriveVector() {
    let x = 0;
    let y = 0;
    if (heldKeys.has('arrowleft') || heldKeys.has('a')) x -= 1;
    if (heldKeys.has('arrowright') || heldKeys.has('d')) x += 1;
    if (heldKeys.has('arrowup') || heldKeys.has('w')) y -= 1;
    if (heldKeys.has('arrowdown') || heldKeys.has('s')) y += 1;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  // Live readout under the robot: what input is driving, the stick, the target,
  // and the exact command (or why nothing is going out). Throttled to ~10 Hz.
  function driveReadout(input, vec, cmd, force) {
    const now = performance.now();
    if (!force && now - readoutMs < 100) return;
    readoutMs = now;
    const live = $('roam-target').value === 'live';
    $('ro-input').textContent = input;
    $('ro-stick').textContent = 'x ' + vec.x.toFixed(2) + ' · y ' + vec.y.toFixed(2);
    $('ro-target').textContent = live ? (writeCommand ? 'Bluetooth robot' : 'Bluetooth robot (not connected)') : 'Simulator';
    $('ro-cmd').textContent = cmd;
    $('drive-readout').dataset.held = /^held/.test(cmd) ? 'true' : 'false';
  }

  function padName(pad) {
    const name = (pad.id || 'Gamepad').replace(/\s*\(.*$/, '').trim() || 'Gamepad';
    return 'Gamepad · ' + name + (pad.mapping === 'standard' ? '' : ' (raw)');
  }

  // D-pad (standard mapping buttons 12-15) drives too: an F310 with its MODE
  // light on swaps the left stick onto the d-pad.
  function padDpad(pad) {
    if (pad.mapping !== 'standard' || pad.buttons.length < 16) return null;
    const on = i => pad.buttons[i]?.pressed;
    const x = (on(15) ? 1 : 0) - (on(14) ? 1 : 0);
    const y = (on(13) ? 1 : 0) - (on(12) ? 1 : 0);
    if (!x && !y) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  function stepDriveLoop(now) {
    if (!roaming || arcade || robot !== 'dash' || activeRun || document.hidden) {
      stopContinuousDrive();
      return;
    }
    let vec = drivePointerId !== null ? driveVec : keyDriveVector();
    let input = drivePointerId !== null ? 'Touch / mouse' : heldKeys.size ? 'Keyboard' : 'none';
    if (gamepadIndex !== null) {
      const pad = readGamepads()[gamepadIndex];
      if (!pad?.connected) {
        stopContinuousDrive();
        $('progress').textContent = 'Gamepad disconnected.';
        return;
      }
      if (headPointerId === null && pad.axes.length >= 4) {
        const x = Math.abs(pad.axes[2]) < 0.12 ? 0 : pad.axes[2];
        const y = Math.abs(pad.axes[3]) < 0.12 ? 0 : pad.axes[3];
        if (x !== lastHeadStick[0] || y !== lastHeadStick[1]) {
          lastHeadStick = [x, y];
          setHeadAim(x, y);
        }
      }
      if (drivePointerId === null && !heldKeys.size) {
        vec = padDpad(pad) || { x: pad.axes[0], y: pad.axes[1] };
        input = padName(pad);
        const length = Math.hypot(vec.x, vec.y);
        if (length < 0.12) gamepadNeedsNeutral = false;
        if (length > 1) { vec.x /= length; vec.y /= length; }
      }
    }
    const mag = Math.hypot(vec.x, vec.y);
    if (mag < 0.12) {
      if (drivePointerId !== null || gamepadIndex !== null) {
        syncDriveKnob(0, 0);
        driveReadout(input, vec, $('roam-target').value === 'live' && writeCommand ? 'stop (0, 0)' : 'stopped');
        lastFrameTime = now;
        if ($('roam-target').value === 'live' && writeCommand && lastBleDriveMs) {
          lastBleDriveMs = 0;
          queueBle(stopMotors);
        }
        joyRaf = requestAnimationFrame(stepDriveLoop);
        return;
      }
      stopContinuousDrive();
      driveReadout(input, { x: 0, y: 0 }, 'stopped', true);
      $('progress').textContent = 'Free Roam ready.';
      return;
    }
    if (gamepadIndex !== null && $('roam-target').value === 'live' &&
        (!$('arm').checked || gamepadNeedsNeutral)) {
      syncDriveKnob(vec.x, vec.y);
      driveReadout(input, vec, !$('arm').checked
        ? 'held · tick "Dash is in a clear floor area"'
        : 'held · let go of the stick once to start');
      joyRaf = requestAnimationFrame(stepDriveLoop);
      return;
    }
    if (!isLiveMotionArmed()) {
      stopContinuousDrive();
      driveReadout(input, vec, writeCommand ? 'held · tick "Dash is in a clear floor area"' : 'held · not connected', true);
      return;
    }

    const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 0.016;
    lastFrameTime = now;
    const speedFactor = speedPct / 100;
    let linearRatio = 0;
    let angularRatio = 0;

    if (steerMode === 'world') {
      const targetDeg = Math.atan2(vec.x, -vec.y) * 180 / Math.PI;
      const diff = ((targetDeg - pose.heading + 540) % 360) - 180;
      const turnStep = 280 * dt;
      if (Math.abs(diff) <= turnStep) pose.heading = targetDeg;
      else pose.heading += Math.sign(diff) * turnStep;
      const align = Math.max(0.2, Math.cos(diff * Math.PI / 180));
      linearRatio = clamp(mag, 0, 1) * align;
      angularRatio = clamp(diff / 90, -1, 1);
    } else {
      linearRatio = clamp(-vec.y, -1, 1);
      angularRatio = clamp(vec.x, -1, 1);
      pose.heading = (pose.heading + angularRatio * 170 * (0.55 + 0.45 * speedFactor) * dt) % 360;
    }

    const mat = $('gridlines');
    const verticalScale = 28;
    const horizontalScale = verticalScale * (mat.clientHeight || 200) / (mat.clientWidth || 440);
    const speedCmPerSec = 18 * (0.25 + 0.9 * speedFactor);
    const dist = (linearRatio * speedCmPerSec * dt) / 12;
    const rad = pose.heading * Math.PI / 180;
    const prevX = pose.x;
    const prevY = pose.y;
    pose.x = clamp(pose.x + Math.sin(rad) * dist * horizontalScale, 5, 95);
    pose.y = clamp(pose.y - Math.cos(rad) * dist * verticalScale, 9, 91);

    if (Math.hypot(pose.x - prevX, pose.y - prevY) > 0.01) {
      const trail = $('track');
      const last = trail.lastElementChild;
      if (!last || Math.hypot(pose.x - parseFloat(last.style.left), pose.y - parseFloat(last.style.top)) > 1.4) {
        const point = document.createElement('span');
        point.className = 'dd-dot';
        point.style.left = pose.x + '%';
        point.style.top = pose.y + '%';
        trail.append(point);
        if (trail.childElementCount > 500) trail.firstElementChild.remove();
      }
    }

    if (drivePointerId === null) syncDriveKnob(vec.x, vec.y);
    paint();
    $('progress').textContent = ($('roam-target').value === 'live' ? 'Robot' : 'Simulator') +
      ' · ' + (steerMode === 'world' ? 'Compass' : 'Drive') + ' · Speed ' + Math.round(speedPct) + '%';

    if ($('roam-target').value === 'live') {
      const maxMm = 320 * speedFactor;
      const maxAng = 320 * (0.5 + 0.5 * speedFactor);
      const lin = Math.round(linearRatio * maxMm);
      const ang = Math.round(-angularRatio * maxAng);
      if (now - lastBleDriveMs >= 80) {
        lastBleDriveMs = now;
        queueBle(drivePacket(lin, ang));
      }
      driveReadout(input, vec, 'drive ' + lin + ' mm/s · turn ' + ang);
    } else {
      driveReadout(input, vec, 'simulator · ' + Math.round(linearRatio * 100) + '% forward · ' +
        Math.round(angularRatio * 100) + '% turn');
    }

    joyRaf = requestAnimationFrame(stepDriveLoop);
  }

  function readGamepads() {
    try { return navigator.getGamepads?.() || []; }
    catch { return []; }
  }

  window.addEventListener('gamepadconnected', ({ gamepad }) => {
    if (gamepadIndex === null) activateGamepad(gamepad);
  });

  window.addEventListener('gamepaddisconnected', ({ gamepad }) => {
    if (gamepad.index === gamepadIndex) stopContinuousDrive();
    if (gamepadIndex === null) $('gamepad').textContent = 'Use gamepad';
  });

  $('gamepad').addEventListener('click', () => {
    if (gamepadIndex !== null) {
      stopContinuousDrive();
      return;
    }
    if (!activateGamepad()) {
      $('gamepad').textContent = navigator.getGamepads ? 'Press a controller button' : 'Gamepads unavailable';
    }
  });

  function activateGamepad(pad = Array.from(readGamepads()).find(p => p?.connected && p.axes.length >= 2)) {
    if (!roaming || arcade || robot !== 'dash' || activeRun || document.hidden || !pad?.connected || pad.axes.length < 2) return false;
    gamepadNeedsNeutral = true;
    lastHeadStick = [0, 0];
    $('gamepad').title = pad.id;
    gamepadIndex = pad.index;
    $('gamepad').setAttribute('aria-pressed', 'true');
    $('gamepad').textContent = 'Stop gamepad';
    $('progress').textContent = 'Steer with the left stick or d-pad. Release it to stop.';
    driveReadout(padName(pad), { x: 0, y: 0 }, 'stopped', true);
    ensureDriveLoop();
    return true;
  }

  function ensureDriveLoop() {
    if (!joyRaf) {
      lastFrameTime = performance.now();
      joyRaf = requestAnimationFrame(stepDriveLoop);
    }
  }

  function padNormalized(pad, clientX, clientY) {
    const rect = pad.getBoundingClientRect();
    const maxR = rect.width * 0.32 || 50;
    let dx = (clientX - (rect.left + rect.width / 2)) / maxR;
    let dy = (clientY - (rect.top + rect.height / 2)) / maxR;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    return { x: dx, y: dy };
  }

  // Drive joystick pointer events
  $('joy-drive').addEventListener('pointerdown', event => {
    if (drivePointerId !== null || event.button !== 0 || activeRun || robot !== 'dash') return;
    if (!isLiveMotionArmed()) return;
    drivePointerId = event.pointerId;
    $('joy-drive').setPointerCapture(event.pointerId);
    const vec = padNormalized($('joy-drive'), event.clientX, event.clientY);
    driveVec.x = vec.x;
    driveVec.y = vec.y;
    syncDriveKnob(vec.x, vec.y);
    ensureDriveLoop();
  });
  $('joy-drive').addEventListener('pointermove', event => {
    if (event.pointerId !== drivePointerId) return;
    const vec = padNormalized($('joy-drive'), event.clientX, event.clientY);
    driveVec.x = vec.x;
    driveVec.y = vec.y;
    syncDriveKnob(vec.x, vec.y);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    $('joy-drive').addEventListener(type, event => {
      if (event.pointerId === drivePointerId) stopContinuousDrive();
    });
  }

  // Head Look joystick pointer + keyboard events
  function setHeadAim(nx, ny) {
    pose.headPan = Math.round(clamp(nx, -1, 1) * 90);
    pose.headTilt = Math.round(ny < 0 ? -ny * 20 : -ny * 10);
    syncHeadKnob();
    paint();
    $('progress').textContent = `Head aim · Pan ${pose.headPan}° · Tilt ${pose.headTilt}°`;
    const now = performance.now();
    if ($('roam-target').value === 'live' && now - lastBleHeadMs >= 80) {
      lastBleHeadMs = now;
      queueBle(headYawPacket(pose.headPan));
      queueBle(headPitchPacket(pose.headTilt));
    }
  }

  $('joy-head').addEventListener('pointerdown', event => {
    if (headPointerId !== null || event.button !== 0 || activeRun) return;
    headPointerId = event.pointerId;
    $('joy-head').setPointerCapture(event.pointerId);
    const vec = padNormalized($('joy-head'), event.clientX, event.clientY);
    setHeadAim(vec.x, vec.y);
  });
  $('joy-head').addEventListener('pointermove', event => {
    if (event.pointerId !== headPointerId) return;
    const vec = padNormalized($('joy-head'), event.clientX, event.clientY);
    setHeadAim(vec.x, vec.y);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    $('joy-head').addEventListener(type, event => {
      if (event.pointerId === headPointerId) headPointerId = null;
    });
  }
  $('joy-head').addEventListener('dblclick', () => setHeadAim(0, 0));
  $('joy-head').addEventListener('keydown', event => {
    if (event.key === '0' || event.key === 'Enter') {
      event.preventDefault();
      setHeadAim(0, 0);
      return;
    }
    const step = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[event.key];
    if (!step) return;
    event.preventDefault();
    pose.headPan = clamp(pose.headPan + step[0], -90, 90);
    pose.headTilt = clamp(pose.headTilt + step[1], -10, 20);
    syncHeadKnob();
    paint();
    $('progress').textContent = `Head aim · Pan ${pose.headPan}° · Tilt ${pose.headTilt}°`;
  });

  // Vertical rainbow color slider (direct pointer drag + native range input)
  function updateHueFromPointer(clientY) {
    const rect = $('go-color-track').getBoundingClientRect();
    const frac = clamp((clientY - rect.top) / (rect.height || 1), 0, 1);
    hue = Math.round((1 - frac) * 360);
    syncColorUI();
    sendBleColor(pose.color);
    $('progress').textContent = `LED color · ${pose.color}`;
  }
  $('go-hue').addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    $('go-hue').setPointerCapture(event.pointerId);
    updateHueFromPointer(event.clientY);
  });
  $('go-hue').addEventListener('pointermove', event => {
    if (event.buttons) updateHueFromPointer(event.clientY);
  });
  $('go-hue').addEventListener('input', () => {
    hue = Number($('go-hue').value);
    syncColorUI();
    sendBleColor(pose.color);
    $('progress').textContent = `LED color · ${pose.color}`;
  });

  // Vertical speedometer slider (direct pointer drag + native range input)
  function updateSpeedFromPointer(clientY) {
    const rect = $('go-speed-track').getBoundingClientRect();
    const frac = clamp((clientY - rect.top) / (rect.height || 1), 0, 1);
    speedPct = Math.round(100 - frac * 80);
    syncSpeedUI();
    $('progress').textContent = `Driving speed · ${speedPct}%`;
  }
  $('go-speed').addEventListener('pointerdown', event => {
    if (event.button !== 0 || robot !== 'dash') return;
    $('go-speed').setPointerCapture(event.pointerId);
    updateSpeedFromPointer(event.clientY);
  });
  $('go-speed').addEventListener('pointermove', event => {
    if (event.buttons && robot === 'dash') updateSpeedFromPointer(event.clientY);
  });
  $('go-speed').addEventListener('input', () => {
    speedPct = Number($('go-speed').value);
    syncSpeedUI();
    $('progress').textContent = `Driving speed · ${speedPct}%`;
  });

  // Steering mode toggles (Robot-relative vs Compass 360)
  for (const button of document.querySelectorAll('[data-steer]')) {
    button.addEventListener('click', () => {
      if (robot !== 'dash' || activeRun) return;
      steerMode = button.dataset.steer;
      for (const b of document.querySelectorAll('[data-steer]')) {
        b.setAttribute('aria-pressed', String(b === button));
      }
      $('progress').textContent = steerMode === 'world'
        ? 'Compass 360 steering active — push stick in the mat direction to steer.'
        : 'Robot-relative steering active.';
    });
  }

  // Eye LED pattern arc
  for (const button of document.querySelectorAll('[data-eye-pattern]')) {
    button.addEventListener('click', () => {
      if (activeRun) return;
      const patternName = button.dataset.eyePattern;
      pose.eyePattern = patternName;
      pose.eye = patternName === 'off' ? 0 : 100;
      for (const b of document.querySelectorAll('[data-eye-pattern]')) {
        b.setAttribute('aria-pressed', String(b === button));
      }
      paint();
      if ($('roam-target').value === 'live') {
        queueBle(eyePatternPacket(eyeMasks[patternName] ?? 0x0fff));
      }
      $('progress').textContent = `Eye pattern · ${button.title}`;
    });
  }

  // Emotes
  const emoteActions = {
    happy: { label: 'Happy', bubble: 'Yay!', pan: 0, tilt: 12, notes: [[523, 0], [659, .1], [784, .2]] },
    curious: { label: 'Curious', bubble: 'Hmm?', pan: 35, tilt: 8, notes: [[392, 0], [523, .14, .18]] },
    surprised: { label: 'Surprised', bubble: 'Whoa!', pan: 0, tilt: 20, notes: [[330, 0, .08], [660, .09, .16]] },
    grumpy: { label: 'Grumpy', bubble: 'Grr!', pan: -25, tilt: -8, notes: [[196, 0, .16], [165, .16, .2]], wave: 'sawtooth' }
  };
  for (const button of document.querySelectorAll('[data-emote]')) {
    button.addEventListener('click', () => {
      if (activeRun) return;
      const cfg = emoteActions[button.dataset.emote];
      if (!cfg) return;
      pose.headPan = cfg.pan;
      pose.headTilt = cfg.tilt;
      syncHeadKnob();
      paint();
      showBubble(cfg.bubble);
      playSynth(cfg.notes, cfg.wave || 'sine');
      if ($('roam-target').value === 'live') {
        queueBle(headYawPacket(cfg.pan));
        queueBle(headPitchPacket(cfg.tilt));
      }
      $('progress').textContent = `Expression · ${cfg.label}`;
    });
  }

  // Sound slots 1-5 + Mic recording
  const slotPresets = {
    1: { name: 'Laser', code: 'SYSTLASER', notes: [[880, 0, .07], [440, .06, .12]], wave: 'sawtooth' },
    2: { name: 'Horn', code: 'SYSTHORN', notes: [[311, 0, .14], [311, .16, .2]], wave: 'triangle' },
    3: { name: 'Birthday', code: 'SYSTBIRTHDAY', notes: [[262, 0], [262, .14], [294, .28], [262, .42], [349, .56], [330, .7]] },
    4: { name: 'Boing', code: 'SYSTBOING', notes: [[240, 0, .08], [480, .08, .12], [360, .2, .14]] },
    5: { name: 'Woohoo', code: 'SYSTWOOHOO', notes: [[440, 0, .09], [587, .09, .09], [784, .18, .2]] }
  };

  function playSlot(slot) {
    const clip = customClips.get(slot);
    if (clip) {
      const player = new Audio(clip.url);
      player.play().catch(() => {});
      showBubble('Clip ' + slot);
      $('progress').textContent = `Playing recorded clip in slot ${slot}.`;
      return;
    }
    const preset = slotPresets[slot];
    if (!preset) return;
    if ($('roam-target').value === 'live') {
      queueBle([24, ...new TextEncoder().encode(preset.code)]);
    } else {
      playSynth(preset.notes, preset.wave || 'sine');
    }
    showBubble(preset.name + '!');
    $('progress').textContent = `Sound ${slot} · ${preset.name}`;
  }

  for (const button of document.querySelectorAll('[data-sound-slot]')) {
    button.addEventListener('click', () => {
      if (activeRun) return;
      selectedSlot = Number(button.dataset.soundSlot);
      for (const b of document.querySelectorAll('[data-sound-slot]')) {
        b.setAttribute('aria-pressed', String(b === button));
      }
      playSlot(selectedSlot);
    });
  }

  function stopMic() {
    micGeneration++;
    clearTimeout(micTimeout);
    if (micRecording?.state === 'recording') micRecording.stop();
    micStream?.getTracks().forEach(track => track.stop());
    micStream = null;
    if ($('go-mic')) $('go-mic').setAttribute('aria-pressed', 'false');
  }

  $('go-mic').addEventListener('click', async () => {
    if (activeRun) return;
    if (micRecording?.state === 'recording') {
      stopMic();
      return;
    }
    if (!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder)) {
      playSynth([[523, 0, .08], [659, .09, .12]]);
      $('progress').textContent = 'Microphone unavailable here. Tap slots 1–5 to play built-in sounds.';
      return;
    }
    const gen = ++micGeneration;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (gen !== micGeneration) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      micStream = stream;
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      micRecording = recorder;
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        micStream = null;
        $('go-mic').setAttribute('aria-pressed', 'false');
        if (chunks.length) {
          const prev = customClips.get(selectedSlot);
          if (prev?.url) URL.revokeObjectURL(prev.url);
          const blob = new Blob(chunks, { type: recorder.mimeType });
          const url = URL.createObjectURL(blob);
          customClips.set(selectedSlot, { url, blob });
          const slotBtn = document.querySelector(`[data-sound-slot="${selectedSlot}"]`);
          if (slotBtn) slotBtn.dataset.hasClip = 'true';
          $('progress').textContent = `Saved voice clip to slot ${selectedSlot}. Tap ${selectedSlot} to play it.`;
        }
      };
      recorder.start();
      $('go-mic').setAttribute('aria-pressed', 'true');
      $('progress').textContent = `Recording voice clip for slot ${selectedSlot}… Tap mic again to finish.`;
      micTimeout = setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop();
      }, 3000);
    } catch {
      stopMic();
      playSynth([[523, 0, .08], [659, .09, .12]]);
      $('progress').textContent = 'Microphone permission unavailable. Tap slots 1–5 for built-in sounds.';
    }
  });

  // Attachment modes (DRIVE / GRIPPER / LAUNCHER) + 3 Quick Action buttons
  const quickIcons = {
    bye: '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="21" r="10.5" fill="#2cc2e3"/><circle cx="18" cy="19" r="5" fill="#0d1c30" stroke="#76efff" stroke-width="1.4"/><rect x="17" y="4" width="16" height="10" rx="5" fill="#ffffff"/><text x="25" y="11" text-anchor="middle" font-size="6.4" font-weight="800" fill="#201936">Bye!</text></svg>',
    wiggle: '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="19" r="11" fill="#2cc2e3"/><circle cx="18" cy="17" r="5.5" fill="#0d1c30" stroke="#a6f7ff" stroke-width="1.5"/><path d="M5 14c-2 3-2 7 0 10M31 14c2 3 2 7 0 10" fill="none" stroke="#ffdf73" stroke-width="2" stroke-linecap="round"/></svg>',
    hi: '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="21" r="10.5" fill="#2cc2e3"/><circle cx="18" cy="19" r="5" fill="#0d1c30" stroke="#76efff" stroke-width="1.4"/><rect x="20" y="4" width="13" height="10" rx="5" fill="#ffffff"/><text x="26.5" y="11" text-anchor="middle" font-size="7" font-weight="800" fill="#201936">Hi!</text></svg>',
    open: '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M9 12c-3 4-3 10 1 13l5-3M27 12c3 4 3 10-1 13l-5-3" fill="none" stroke="#18223d" stroke-width="2.6" stroke-linecap="round"/><rect x="12" y="21" width="12" height="5" rx="2.5" fill="#18223d"/></svg>',
    grab: '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M13 11c-2 4-2 9 2 12M23 11c2 4 2 9-2 12" fill="none" stroke="#0c2033" stroke-width="2.6" stroke-linecap="round"/><circle cx="18" cy="17" r="4" fill="#ffdf73"/></svg>',
    release: '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M8 15l5-5m15 5-5-5M18 10v14m-4-4 4 4 4-4" fill="none" stroke="#18223d" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    load: '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="15" r="6" fill="#ff4d6d" stroke="#ffffff" stroke-width="1.5"/><path d="M10 25h16" stroke="#18223d" stroke-width="3" stroke-linecap="round"/></svg>',
    launch: '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M11 25L24 12m0 0h-8m8 0v8" fill="none" stroke="#0c2033" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="26" cy="10" r="3.5" fill="#ff4d6d"/></svg>',
    clear: '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M12 12l12 12M24 12L12 24" stroke="#18223d" stroke-width="2.6" stroke-linecap="round"/></svg>'
  };

  function doWiggle() {
    clearInterval(wiggleTimer);
    let step = 0;
    const base = pose.heading;
    playSynth([[392, 0, .07], [494, .07, .07], [392, .14, .07], [587, .21, .12]]);
    showBubble('Wiggle!');
    wiggleTimer = setInterval(() => {
      const offsets = [-14, 14, -10, 10, 0];
      pose.heading = base + offsets[step++];
      paint();
      if (step >= offsets.length) clearInterval(wiggleTimer);
    }, 65);
    $('progress').textContent = 'Wiggle dance!';
  }

  function setGripperState(state, released = false) {
    pose.gripper = state;
    paint();
    playSynth(state === 'closed' ? [[320, 0, .08], [260, .08, .1]] : [[280, 0, .08], [420, .08, .1]]);
    showBubble(released ? 'Released!' : (state === 'closed' ? 'Grabbed!' : 'Open!'));
    $('progress').textContent = released ? 'Gripper released.' : (state === 'closed' ? 'Gripper closed.' : 'Gripper opened.');
  }

  function loadLauncherBall() {
    pose.ballLoaded = true;
    const ball = $('ball');
    ball.style.left = pose.x + '%';
    ball.style.top = pose.y + '%';
    ball.hidden = false;
    playSynth([[340, 0, .08], [460, .07, .09]]);
    showBubble('Loaded!');
    $('progress').textContent = 'Launcher loaded. Tap Launch! to fire.';
  }

  function fireLauncherBall() {
    if (!pose.ballLoaded) loadLauncherBall();
    pose.ballLoaded = false;
    if (ballRaf) cancelAnimationFrame(ballRaf);
    const ball = $('ball');
    const startX = pose.x;
    const startY = pose.y;
    const rad = pose.heading * Math.PI / 180;
    const mat = $('gridlines');
    const vScale = 44;
    const hScale = vScale * (mat.clientHeight || 200) / (mat.clientWidth || 440);
    const start = performance.now();
    playSynth([[640, 0, .06], [880, .05, .1], [320, .12, .16]], 'triangle');
    showBubble('Launch!');
    $('progress').textContent = 'Ball launched!';
    function step(now) {
      const t = Math.min(1, (now - start) / 420);
      const ease = 1 - Math.pow(1 - t, 2);
      ball.style.left = clamp(startX + Math.sin(rad) * ease * hScale, 3, 97) + '%';
      ball.style.top = clamp(startY - Math.cos(rad) * ease * vScale, 4, 96) + '%';
      ball.hidden = false;
      if (t < 1) ballRaf = requestAnimationFrame(step);
      else {
        ballRaf = 0;
        setTimeout(() => { if (!pose.ballLoaded) ball.hidden = true; }, 650);
      }
    }
    ballRaf = requestAnimationFrame(step);
  }

  function clearLauncherBall() {
    pose.ballLoaded = false;
    if (ballRaf) { cancelAnimationFrame(ballRaf); ballRaf = 0; }
    $('ball').hidden = true;
    $('progress').textContent = 'Launcher cleared.';
  }

  const quickPresets = {
    drive: [
      { icon: 'bye', label: 'Say Bye', title: 'Bye!', run: () => { showBubble('Bye!'); playSynth([[587, 0, .1], [440, .11, .16]]); $('progress').textContent = 'Dash says Bye!'; } },
      { icon: 'wiggle', label: 'Wiggle', title: 'Wiggle', run: doWiggle },
      { icon: 'hi', label: 'Say Hi', title: 'Hi!', run: () => { showBubble('Hi!'); playSynth([[440, 0, .1], [587, .11, .16]]); $('progress').textContent = 'Dash says Hi!'; } }
    ],
    gripper: [
      { icon: 'open', label: 'Open gripper jaws', title: 'Open jaws', run: () => setGripperState('open') },
      { icon: 'grab', label: 'Grab with gripper', title: 'Grab', run: () => setGripperState('closed') },
      { icon: 'release', label: 'Release gripper', title: 'Release', run: () => setGripperState('open', true) }
    ],
    launcher: [
      { icon: 'load', label: 'Load launcher ball', title: 'Load ball', run: loadLauncherBall },
      { icon: 'launch', label: 'Launch ball', title: 'Launch!', run: fireLauncherBall },
      { icon: 'clear', label: 'Clear launcher', title: 'Clear', run: clearLauncherBall }
    ]
  };

  function syncQuickActions() {
    const set = quickPresets[attachment] || quickPresets.drive;
    set.forEach((item, idx) => {
      const btn = $('go-q' + (idx + 1));
      if (!btn) return;
      btn.setAttribute('aria-label', item.label);
      btn.title = item.title;
      btn.innerHTML = quickIcons[item.icon];
    });
  }

  for (const button of document.querySelectorAll('[data-attachment]')) {
    button.addEventListener('click', () => {
      if (robot !== 'dash' || activeRun) return;
      attachment = button.dataset.attachment;
      for (const b of document.querySelectorAll('[data-attachment]')) {
        b.setAttribute('aria-pressed', String(b === button));
      }
      pose.gripper = attachment === 'gripper' ? 'open' : 'none';
      if (attachment !== 'launcher') clearLauncherBall();
      syncQuickActions();
      paint();
      $('progress').textContent = `Attachment mode · ${attachment.toUpperCase()}`;
    });
  }

  for (const idx of [0, 1, 2]) {
    $('go-q' + (idx + 1)).addEventListener('click', () => {
      if (activeRun) return;
      quickPresets[attachment]?.[idx]?.run();
    });
  }

  // Arcade Star Patrol discrete step helper (kept for Arcade mode)
  async function roam(step, hold) {
    if (!roaming || activeRun || connecting || document.hidden) return;
    const motion = commands[step.type].motion;
    if (motion && robot !== 'dash') return;

    const controller = new AbortController();
    controller.live = false;
    controller.roam = true;
    const { signal } = controller;
    activeRun = controller;
    heldDirection = hold;
    $('progress').textContent = 'Arcade · ' + commands[step.type].label;
    refreshControls();

    let message = 'Arcade ready.';
    try {
      do {
        signal.throwIfAborted();
        await execute(step, null, signal);
      } while (hold && heldDirection === hold);
    } catch {
      message = 'Arcade stopped.';
    } finally {
      heldDirection = undefined;
      $('progress').textContent = message;
      activeRun = undefined;
      refreshControls();
    }
  }

  function drive(direction, hold) {
    if (arcade && (!playing || $('game').value !== 'stars')) return;
    const turn = direction === 'left' || direction === 'right';
    return roam({ type: direction, value: turn ? 15 : 3 }, hold);
  }

  function stop() {
    stopContinuousDrive();
    stopMic();
    if (!activeRun || activeRun.signal.aborted) return;
    activeRun.abort();
    $('progress').textContent = 'Stopping…';
    refreshControls();
  }

  const driveKeys = {
    arrowup: 'forward', w: 'forward',
    arrowleft: 'left', a: 'left',
    arrowdown: 'reverse', s: 'reverse',
    arrowright: 'right', d: 'right'
  };

  $('sim').addEventListener('click', () => run(false));
  $('run').addEventListener('click', () => run(true));
  $('stop').addEventListener('click', stop);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') stop();
    if (event.defaultPrevented || !roaming || robot !== 'dash' || event.ctrlKey || event.metaKey || event.altKey ||
        event.target.closest?.('input, select, textarea, [contenteditable], #dd-joy-head')) return;
    const key = event.key.toLowerCase();
    if (!Object.hasOwn(driveKeys, key)) return;
    event.preventDefault();
    if (arcade) {
      if (!event.repeat) drive(driveKeys[key], key);
      return;
    }
    if (!heldKeys.has(key)) {
      heldKeys.add(key);
      ensureDriveLoop();
    }
  });
  document.addEventListener('keyup', event => {
    const key = event.key.toLowerCase();
    if (heldDirection === key) heldDirection = undefined;
    if (heldKeys.delete(key) && heldKeys.size === 0 && drivePointerId === null) {
      stopContinuousDrive();
    }
  });
  window.addEventListener('blur', () => {
    stopContinuousDrive();
    if (activeRun?.roam) stop();
  });
  window.addEventListener('pagehide', () => {
    stopContinuousDrive();
    stopMic();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopContinuousDrive();
      stopMic();
      if (activeRun?.live || activeRun?.roam) stop();
    }
  });

  syncColorUI();
  syncSpeedUI();
  syncQuickActions();
  switchRobot();
})();
