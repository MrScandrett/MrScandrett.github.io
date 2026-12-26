// VR Technology: the brick game, on screen and in a headset.
// Loaded by lessons/applied-physics-materials/vr-technology.html
(function() {
  var scene = document.getElementById('breakout-scene');
  if (!scene) return;

  var ball = document.getElementById('ball');
  var paddle = document.getElementById('paddle');
  var container = document.getElementById('vr-breakout-container');
  var foot = document.getElementById('vr-breakout-foot');
  var scoreEl = document.getElementById('vr-breakout-score');
  var statusEl = document.getElementById('vr-breakout-status');
  var vrPanel = document.getElementById('vr-ui-panel');
  var vrControls = document.getElementById('vr-ui-controls');
  var vrScoreText = document.getElementById('vr-score-text');
  var vrStatusText = document.getElementById('vr-status-text');
  var brickIds = [];
  var keys = {};
  var rafId = 0;
  var lastTime = 0;
  var score = 0;
  var bricksRemaining = 0;
  var state = 'ready';
  var paddleX = 0;
  var mouseX = 0.5;
  var mouseActive = false;
  var ballVelocity = { x: 0, y: 0 };
  var controls = { left: false, right: false, vrAxis: 0 };
  var BOUNDS = {
    left: -3.85,
    right: 3.85,
    top: 3.15,
    bottom: -2.35,
    paddleY: -1.4,
    paddleHalfWidth: 0.72,
    ballRadius: 0.15
  };

  for (var brickIndex = 0; brickIndex < 18; brickIndex++) {
    brickIds.push('brick-' + brickIndex);
  }

  var buttons = {
    start: document.getElementById('vr-game-start'),
    reset: document.getElementById('vr-game-reset'),
    fullscreen: document.getElementById('vr-game-fullscreen')
  };
  var vrButtons = {
    start: document.getElementById('vr-button-start'),
    reset: document.getElementById('vr-button-reset'),
    exit: document.getElementById('vr-button-exit')
  };
  var vrButtonStyles = {
    start: {
      idleColor: '#132950',
      hoverColor: '#1d4b78',
      emissive: '#00d4ff',
      label: document.getElementById('vr-button-start-label')
    },
    reset: {
      idleColor: '#3f2d10',
      hoverColor: '#6b4918',
      emissive: '#ffb86c',
      label: document.getElementById('vr-button-reset-label')
    },
    exit: {
      idleColor: '#4d1424',
      hoverColor: '#7a1f39',
      emissive: '#ff79c6',
      label: document.getElementById('vr-button-exit-label')
    }
  };
  var hoveredVrButton = null;
  var hoveredCounts = new WeakMap();
  var lastVrActionAt = 0;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function setScore(nextScore) {
    score = nextScore;
    if (scoreEl) scoreEl.textContent = String(score);
    if (vrScoreText) vrScoreText.setAttribute('value', String(score));
  }

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
    if (vrStatusText) vrStatusText.setAttribute('value', text);
  }

  function setImmersiveButtonState(isSupported) {
    buttons.fullscreen.dataset.immersiveSupported = isSupported ? 'true' : 'false';
    buttons.fullscreen.textContent = isSupported ? '◉ Enter Full VR' : 'VR unavailable';
    buttons.fullscreen.title = isSupported
      ? 'Start an immersive WebXR session in the headset'
      : 'Immersive WebXR requires HTTPS and a supported headset browser';
  }

  function detectImmersiveVr() {
    if (!window.isSecureContext) {
      setImmersiveButtonState(false);
      setStatus('HTTPS Required');
      return;
    }

    if (!navigator.xr || typeof navigator.xr.isSessionSupported !== 'function') {
      setImmersiveButtonState(false);
      return;
    }

    navigator.xr.isSessionSupported('immersive-vr').then(function(isSupported) {
      setImmersiveButtonState(isSupported);
    }).catch(function() {
      setImmersiveButtonState(false);
    });
  }

  function setState(nextState) {
    state = nextState;
    if (state === 'running') {
      buttons.start.textContent = '⏸ Pause Game';
      if (vrButtonStyles.start.label) vrButtonStyles.start.label.setAttribute('value', 'Pause Game');
    } else if (state === 'paused') {
      buttons.start.textContent = '▶ Resume Game';
      if (vrButtonStyles.start.label) vrButtonStyles.start.label.setAttribute('value', 'Resume Game');
    } else {
      buttons.start.textContent = '▶ Start Game';
      if (vrButtonStyles.start.label) vrButtonStyles.start.label.setAttribute('value', 'Start Game');
    }

    setVrControlsVisible(state !== 'running');
  }

  function setVrPanelVisible(isVisible) {
    if (vrPanel) vrPanel.setAttribute('visible', !!isVisible);
    if (foot) foot.style.display = isVisible ? 'none' : '';
  }

  function setVrControlsVisible(isVisible) {
    if (vrControls) vrControls.setAttribute('visible', !!isVisible);
  }

  function setVrButtonActive(buttonEl, isActive) {
    if (!buttonEl) return;
    var key = buttonEl.dataset.button;
    var style = vrButtonStyles[key];
    if (!style) return;

    buttonEl.setAttribute('color', isActive ? style.hoverColor : style.idleColor);
    buttonEl.setAttribute(
      'material',
      'emissive: ' + style.emissive + '; emissiveIntensity: ' + (isActive ? 0.5 : 0.12)
    );

    if (style.label) {
      style.label.setAttribute('color', isActive ? '#0a0820' : '#f8fbff');
    }
  }

  function updateHoveredButton(buttonEl, delta) {
    if (!buttonEl) return;
    var nextCount = Math.max((hoveredCounts.get(buttonEl) || 0) + delta, 0);
    hoveredCounts.set(buttonEl, nextCount);
    setVrButtonActive(buttonEl, nextCount > 0);
    if (nextCount > 0) {
      hoveredVrButton = buttonEl;
    } else if (hoveredVrButton === buttonEl) {
      hoveredVrButton = null;
    }
  }

  function pulseVrButton(buttonEl) {
    if (!buttonEl) return;
    setVrButtonActive(buttonEl, true);
    window.setTimeout(function() {
      var count = hoveredCounts.get(buttonEl) || 0;
      setVrButtonActive(buttonEl, count > 0);
    }, 160);
  }

  function invokeVrAction(action) {
    var now = Date.now();
    if (now - lastVrActionAt < 220) return;
    lastVrActionAt = now;

    if (action === 'start') {
      startGame();
      return;
    }

    if (action === 'reset') {
      stopLoop();
      setState('ready');
      resetRound();
      return;
    }

    if (action === 'exit') {
      if (scene.is('vr-mode')) {
        scene.exitVR();
      }
    }
  }

  function bindVrButton(buttonEl) {
    if (!buttonEl) return;

    setVrButtonActive(buttonEl, false);

    buttonEl.addEventListener('raycaster-intersected', function() {
      updateHoveredButton(buttonEl, 1);
    });

    buttonEl.addEventListener('raycaster-intersected-cleared', function() {
      updateHoveredButton(buttonEl, -1);
    });

    buttonEl.addEventListener('mouseenter', function() {
      updateHoveredButton(buttonEl, 1);
    });

    buttonEl.addEventListener('mouseleave', function() {
      updateHoveredButton(buttonEl, -1);
    });

    buttonEl.addEventListener('click', function() {
      pulseVrButton(buttonEl);
      invokeVrAction(buttonEl.dataset.button);
    });
  }

  Object.keys(vrButtons).forEach(function(key) {
    bindVrButton(vrButtons[key]);
  });

  ['left-hand', 'right-hand'].forEach(function(id) {
    var hand = document.getElementById(id);
    if (!hand) return;

    ['triggerdown', 'abuttondown', 'xbuttondown'].forEach(function(eventName) {
      hand.addEventListener(eventName, function() {
        if (!hoveredVrButton) return;
        pulseVrButton(hoveredVrButton);
        invokeVrAction(hoveredVrButton.dataset.button);
      });
    });
  });

  function updatePaddleVisual() {
    paddle.setAttribute('position', { x: paddleX, y: BOUNDS.paddleY, z: -5 });
  }

  function updateBallVisual(position) {
    ball.setAttribute('position', { x: position.x, y: position.y, z: -5 });
  }

  function getBallPosition() {
    var pos = ball.getAttribute('position');
    return { x: pos.x, y: pos.y };
  }

  function resetBricks() {
    bricksRemaining = brickIds.length;
    brickIds.forEach(function(id) {
      var brick = document.getElementById(id);
      if (brick) {
        brick.setAttribute('visible', true);
        brick.dataset.destroyed = '';
      }
    });
  }

  function resetRound() {
    paddleX = 0;
    mouseX = 0.5;
    mouseActive = false;
    controls.vrAxis = 0;
    ballVelocity.x = 3.1;
    ballVelocity.y = 4.45;
    setScore(0);
    resetBricks();
    updatePaddleVisual();
    updateBallVisual({ x: 0, y: -0.82 });
    setStatus('Ready');
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function endGame(statusText, buttonText) {
    stopLoop();
    setState('ready');
    setStatus(statusText);
    buttons.start.textContent = buttonText;
    if (vrButtonStyles.start.label) vrButtonStyles.start.label.setAttribute('value', buttonText.replace(/^[^A-Za-z]+/, '').trim() || 'Start Game');
  }

  function destroyBrick(brick, ballPos) {
    brick.dataset.destroyed = '1';
    brick.setAttribute('visible', false);
    bricksRemaining -= 1;
    setScore(score + 10);

    var brickPos = brick.getAttribute('position');
    var offsetX = ballPos.x - brickPos.x;
    var offsetY = ballPos.y - brickPos.y;

    if (Math.abs(offsetX) > Math.abs(offsetY)) {
      ballVelocity.x *= -1;
    } else {
      ballVelocity.y *= -1;
    }

    ballVelocity.x *= 1.015;
    ballVelocity.y *= 1.015;

    if (bricksRemaining <= 0) {
      endGame('You Win', '★ Play Again');
    } else {
      setStatus('Brick Cleared');
    }
  }

  function updatePaddlePosition(dt) {
    var moveDir = 0;
    if (controls.left && !controls.right) moveDir = -1;
    if (controls.right && !controls.left) moveDir = 1;
    if (Math.abs(controls.vrAxis) > 0.14) moveDir += controls.vrAxis;

    var targetX = paddleX;
    if (mouseActive) {
      targetX = (mouseX - 0.5) * 7.2;
    } else if (moveDir !== 0) {
      targetX += moveDir * dt * 5.8;
    }

    paddleX = clamp(targetX, -3.15, 3.15);
    updatePaddleVisual();
  }

  function updateBallPosition(dt) {
    var pos = getBallPosition();
    pos.x += ballVelocity.x * dt;
    pos.y += ballVelocity.y * dt;

    if (pos.x <= BOUNDS.left + BOUNDS.ballRadius) {
      pos.x = BOUNDS.left + BOUNDS.ballRadius;
      ballVelocity.x = Math.abs(ballVelocity.x);
    }
    if (pos.x >= BOUNDS.right - BOUNDS.ballRadius) {
      pos.x = BOUNDS.right - BOUNDS.ballRadius;
      ballVelocity.x = -Math.abs(ballVelocity.x);
    }
    if (pos.y >= BOUNDS.top - BOUNDS.ballRadius) {
      pos.y = BOUNDS.top - BOUNDS.ballRadius;
      ballVelocity.y = -Math.abs(ballVelocity.y);
    }

    if (pos.y <= BOUNDS.bottom) {
      updateBallVisual(pos);
      endGame('Game Over', '✦ Try Again');
      return;
    }

    var paddleBandTop = BOUNDS.paddleY + 0.18 + BOUNDS.ballRadius;
    var paddleBandBottom = BOUNDS.paddleY - 0.18 - BOUNDS.ballRadius;
    if (
      ballVelocity.y < 0 &&
      pos.y >= paddleBandBottom &&
      pos.y <= paddleBandTop &&
      Math.abs(pos.x - paddleX) <= BOUNDS.paddleHalfWidth
    ) {
      var impactOffset = clamp((pos.x - paddleX) / BOUNDS.paddleHalfWidth, -1, 1);
      pos.y = paddleBandTop;
      ballVelocity.y = Math.abs(ballVelocity.y) * 1.02;
      ballVelocity.x += impactOffset * 1.55;
      ballVelocity.x = clamp(ballVelocity.x, -6.8, 6.8);
      setStatus('Rally');
    }

    for (var i = 0; i < brickIds.length; i++) {
      var brick = document.getElementById(brickIds[i]);
      if (!brick || brick.dataset.destroyed === '1') continue;

      var brickPos = brick.getAttribute('position');
      if (
        Math.abs(pos.x - brickPos.x) <= 0.55 &&
        Math.abs(pos.y - brickPos.y) <= 0.27
      ) {
        destroyBrick(brick, pos);
        break;
      }
    }

    updateBallVisual(pos);
  }

  function tick(time) {
    if (state !== 'running') return;
    if (!lastTime) lastTime = time;

    var dt = Math.min((time - lastTime) / 1000, 0.025);
    lastTime = time;

    updatePaddlePosition(dt);
    updateBallPosition(dt);

    if (state === 'running') {
      rafId = requestAnimationFrame(tick);
    }
  }

  function startGame() {
    if (state === 'running') {
      stopLoop();
      setState('paused');
      setStatus('Paused');
      return;
    }

    if (state === 'ready') {
      resetRound();
    }

    setState('running');
    setStatus('In Play');
    lastTime = 0;
    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener('keydown', function(e) {
    var key = e.key.toLowerCase();
    keys[key] = true;
    controls.left = !!(keys.arrowleft || keys.a);
    controls.right = !!(keys.arrowright || keys.d);

    if (key === ' ' && buttons.start) {
      e.preventDefault();
      startGame();
    }
  });

  window.addEventListener('keyup', function(e) {
    var key = e.key.toLowerCase();
    keys[key] = false;
    controls.left = !!(keys.arrowleft || keys.a);
    controls.right = !!(keys.arrowright || keys.d);
  });

  container.addEventListener('mousemove', function(e) {
    var rect = container.getBoundingClientRect();
    mouseX = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    mouseActive = true;
  });

  container.addEventListener('mouseleave', function() {
    mouseActive = false;
  });

  scene.addEventListener('axismove', function(event) {
    var axis = event.detail && event.detail.axis;
    if (!axis || !axis.length) return;
    controls.vrAxis = clamp(axis[2] || axis[0] || 0, -1, 1);
  });

  scene.addEventListener('enter-vr', function() {
    setVrPanelVisible(true);
    setVrControlsVisible(state !== 'running');
    setStatus(state === 'running' ? 'VR Active' : 'Ready for VR');
    buttons.fullscreen.textContent = '⛶ Exit VR';
  });

  scene.addEventListener('exit-vr', function() {
    controls.vrAxis = 0;
    hoveredVrButton = null;
    Object.keys(vrButtons).forEach(function(key) {
      hoveredCounts.set(vrButtons[key], 0);
      setVrButtonActive(vrButtons[key], false);
    });
    setVrPanelVisible(false);
    setVrControlsVisible(true);
    setStatus(state === 'running' ? 'In Play' : 'Ready');
    buttons.fullscreen.textContent = '◉ Enter Full VR';
  });

  buttons.start.addEventListener('click', startGame);

  buttons.reset.addEventListener('click', function() {
    stopLoop();
    setState('ready');
    resetRound();
  });

  buttons.fullscreen.addEventListener('click', function() {
    if (scene.is('vr-mode')) {
      scene.exitVR();
      return;
    }

    if (typeof scene.enterVR === 'function') {
      scene.enterVR().catch(function(error) {
        var reason = error && error.name === 'SecurityError' ? 'HTTPS Required' : 'VR Permission Denied';
        setStatus(reason);
        buttons.fullscreen.textContent = 'Try Full VR Again';
      });
    } else {
      setStatus('VR Unsupported');
    }
  });

  document.addEventListener('visibilitychange', function() {
    if (document.hidden && state === 'running') {
      stopLoop();
      setState('paused');
      setStatus('Paused');
    }
  });

  setVrPanelVisible(false);
  setVrControlsVisible(true);
  resetRound();
  detectImmersiveVr();
})();
