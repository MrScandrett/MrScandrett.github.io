(() => {
  'use strict';

  const $ = id => document.getElementById('dd-' + id);
  const storageKey = 'classroomos.dash-dot.v1';
  const uuid = short => 'af23' + short + '-879d-6186-1f49-deca0e85d9c1';
  const serviceId = uuid('7777');
  const maxSteps = 32;
  const commands = {
    forward: { label: 'Drive forward', motion: true, value: 12, min: 3, max: 24, step: 1, unit: 'cm' },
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
    $('connect').disabled = connecting || busy;
    $('connect').textContent = connected ? 'Disconnect' : 'Connect Bluetooth';
    $('sim').disabled = busy || !projects[robot].steps.length;
    $('run').disabled = busy || !connected || !projects[robot].steps.length;
    $('stop').disabled = !busy || activeRun.signal.aborted;
    $('reset').disabled = busy;
    $('reset').hidden = arcade;
    $('arm-label').hidden = robot !== 'dash' || !connected ||
      (roaming && $('roam-target').value !== 'live');
    $('arm').disabled = busy;
    for (const block of $('palette').children) block.disabled = busy || projects[robot].steps.length >= maxSteps;
    for (const id of ['hardware-mode','game-mode','game','start-game','controller']) $(id).disabled = busy;
    if (arcade) $('connect').disabled = true;
    for (const id of ['repeat', 'starter', 'load', 'clear']) $(id).disabled = busy;
    $('steps').inert = busy;
    for (const id of ['program-mode', 'roam-mode', 'roam-target', 'apply-color', 'toggle-eye', 'play-sound']) {
      $(id).disabled = busy;
    }
    $('roam-target').options[1].disabled = !connected;
    $('sim').hidden = roaming;
    $('run').hidden = roaming;
    $('drive').hidden = robot !== 'dash';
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

  function paint() {
    const bot = $('bot');
    bot.style.left = pose.x + '%';
    bot.style.top = pose.y + '%';
    bot.style.setProperty('--heading', pose.heading + 'deg');
    bot.style.setProperty('--lamp', pose.color);
    bot.style.setProperty('--eye', pose.eye / 100);
  }

  function resetMat() {
    pose = { x: robot === 'dash' ? 30 : 50, y: robot === 'dash' ? 82 : 50, heading: 0, eye: 100, color: '#58deff' };
    $('bot').dataset.robot = robot;
    $('gridlines').dataset.robot = robot;
    $('track').replaceChildren();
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
    $('progress').textContent = roaming ? 'Free Roam ready.' : 'Program ready.';
    refreshControls();
  }

  $('hardware-mode').onclick = () => setMode(false, false, true);
  $('program-mode').addEventListener('click', () => setMode(false));
  $('roam-mode').addEventListener('click', () => setMode(true));
  $('roam-target').addEventListener('change', () => {
    $('arm').checked = false;
    refreshControls();
  });
  $('robot').addEventListener('change', switchRobot);
  $('repeat').addEventListener('change', () => {
    projects[robot].repeat = Number($('repeat').value);
    save();
  });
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
  $('controller').onchange = () => {
    const swipe = $('controller').value === 'swipe';
    $('swipe').hidden = !swipe;
    document.querySelector('.dd-dpad').hidden = swipe;
    $('pad-help').hidden = swipe;
  };
  let origin;
  $('swipe').onpointerdown = event => {
    if (!event.isPrimary) return;
    origin = [event.clientX,event.clientY];
    $('swipe').setPointerCapture(event.pointerId);
  };
  $('swipe').onpointercancel = () => { origin = null; };
  $('swipe').onpointerup = event => {
    if (!origin || !event.isPrimary) return;
    const dx = event.clientX-origin[0], dy = event.clientY-origin[1];
    origin = null;
    if (Math.max(Math.abs(dx),Math.abs(dy)) < 12) return;
    drive(Math.abs(dx)>Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'reverse':'forward'));
  };

  function resetGame() {
    ++gameVersion;
    playing = listening = false;
    score = answer = 0;
    pattern = [];
    $('star').hidden = true;
    $('game-controls').replaceChildren();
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
    if (activeRun?.live) activeRun.abort();
    $('link').textContent = 'Bluetooth disconnected. Reconnect to run on the robot.';
    refreshControls();
  }

  $('connect').addEventListener('click', async () => {
    if (writeCommand) {
      device.gatt.disconnect();
      return;
    }
    if (!isSecureContext || !navigator.bluetooth) {
      $('link').textContent = 'Bluetooth is unavailable here. Open in desktop Chrome or Edge over HTTPS or localhost.';
      return;
    }
    connecting = true;
    refreshControls();
    $('link').textContent = 'Choose your robot in the Bluetooth picker.';
    try {
      device = await navigator.bluetooth.requestDevice({ filters: [{ services: [serviceId] }] });
      device.addEventListener('gattserverdisconnected', disconnected, { once: true });
      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(serviceId);
      const characteristic = await service.getCharacteristic(uuid('0002'));
      if (robot === 'dash') {
        // Dash exposes the wheel/head notification characteristic; Dot does not.
        await service.getCharacteristic(uuid('0006'));
      }
      if (!device?.gatt.connected) throw new Error('Bluetooth disconnected during setup.');
      if (characteristic.properties.write) {
        writeCommand = packet => characteristic.writeValueWithResponse(packet);
      } else if (characteristic.properties.writeWithoutResponse) {
        writeCommand = packet => characteristic.writeValueWithoutResponse(packet);
      } else {
        throw new Error('The selected robot did not expose a writable command channel.');
      }
      $('link').textContent = 'Connected to ' + (device.name || $('robot').selectedOptions[0].text) + ' · Bluetooth LE';
    } catch (error) {
      const failedDevice = device;
      device = undefined;
      writeCommand = undefined;
      failedDevice?.removeEventListener('gattserverdisconnected', disconnected);
      if (failedDevice?.gatt?.connected) failedDevice.gatt.disconnect();
      $('link').textContent = error.name === 'NotFoundError'
        ? 'No matching robot selected. Check power and Bluetooth, and close other robot apps.'
        : 'Could not connect in ' + $('robot').selectedOptions[0].text + ' mode. Check the robot type and close other robot apps.';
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
      ms: Math.max(250, Math.round(step.value / (turn ? 90 : 12) * 1000))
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

  const directionButtons = [...$('drive').querySelectorAll('[data-direction]')];
  const driveKeys = {
    arrowup: 'forward', w: 'forward',
    arrowleft: 'left', a: 'left',
    arrowdown: 'reverse', s: 'reverse',
    arrowright: 'right', d: 'right'
  };

  async function roam(step, hold) {
    if (!roaming || activeRun || connecting || document.hidden) return;
    const motion = commands[step.type].motion;
    if (motion && robot !== 'dash') return;
    const live = !arcade && $('roam-target').value === 'live';
    if (live && !writeCommand) return;
    if (live && motion && !$('arm').checked) {
      $('progress').textContent = 'Confirm Dash is in a clear floor area before driving.';
      $('arm').focus();
      return;
    }
    if (!live && step.type === 'sound' && window.AudioContext) {
      audio ||= new AudioContext();
      audio.resume().catch(() => {});
    }

    const controller = new AbortController();
    controller.live = live;
    controller.roam = true;
    const { signal } = controller;
    const writer = live ? writeCommand : null;
    const send = writer ? packet => writer(Uint8Array.from(packet)) : null;
    activeRun = controller;
    heldDirection = hold;
    const direction = directionButtons.find(button => button.dataset.direction === step.type);
    direction?.setAttribute('data-active', '');
    $('progress').textContent = (live ? 'Robot' : 'Simulator') + ' · ' + commands[step.type].label;
    refreshControls();

    let message = 'Free Roam ready.';
    try {
      do {
        signal.throwIfAborted();
        await execute(step, send, signal);
      } while (hold && heldDirection === hold);
    } catch {
      message = signal.aborted ? 'Free Roam stopped.' : 'Bluetooth command failed. Check the robot and reconnect.';
    } finally {
      if (send && motion && message !== 'Free Roam ready.') {
        $('arm').checked = false;
        try {
          await send(stopMotors);
        } catch {
          message = 'Motor stop could not be confirmed. If Dash is moving, use its power button.';
        }
      }
      heldDirection = undefined;
      direction?.removeAttribute('data-active');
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

  function release(hold) {
    if (heldDirection === hold) heldDirection = undefined;
  }

  for (const button of directionButtons) {
    button.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || activeRun) return;
      button.setPointerCapture(event.pointerId);
      drive(button.dataset.direction, event.pointerId);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(type, event => release(event.pointerId));
    }
    button.addEventListener('click', event => {
      if (event.detail === 0) drive(button.dataset.direction);
    });
  }

  $('apply-color').addEventListener('click', () => roam({ type: 'color', value: $('roam-color').value }));
  $('toggle-eye').addEventListener('click', () => roam({ type: 'eye', value: pose.eye ? 0 : 100 }));
  $('play-sound').addEventListener('click', () => roam({ type: 'sound' }));

  function stop() {
    if (!activeRun || activeRun.signal.aborted) return;
    activeRun.abort();
    $('progress').textContent = 'Stopping…';
    refreshControls();
  }

  $('sim').addEventListener('click', () => run(false));
  $('run').addEventListener('click', () => run(true));
  $('stop').addEventListener('click', stop);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') stop();
    if (event.defaultPrevented || !roaming || robot !== 'dash' || event.ctrlKey || event.metaKey || event.altKey ||
        event.target.closest?.('input, select, textarea, [contenteditable]')) return;
    const key = event.key.toLowerCase();
    if (!Object.hasOwn(driveKeys, key)) return;
    event.preventDefault();
    if (!event.repeat) drive(driveKeys[key], key);
  });
  document.addEventListener('keyup', event => release(event.key.toLowerCase()));
  window.addEventListener('blur', () => {
    if (activeRun?.roam) stop();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (activeRun?.live || activeRun?.roam)) stop();
  });

  switchRobot();
})();
