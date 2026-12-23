/* Interactive 3D Assembly Tutorial Explorer for ELEGOO Smart Robot Car V4.0.
   Inspired by the ELEGOO Kit App assembly viewer: 12-step interactive build
   with OrbitControls, smooth vertical drop-in animation, Explode mode, and a
   collapsible part preview card (Step 9 highlights GY-521 Module x 1). */
import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';

const root = document.getElementById('rc-assembly');
if (root) {
  const STEPS = [
    {
      num: 1,
      title: 'Bottom Chassis Plate × 1',
      role: 'Lower black acrylic deck that holds the 4 TT motors, IR line tracker, and 6 brass standoffs.',
      pins: 'Mechanical base · 23 × 15 cm footprint',
      focus: [0, 0.25, 0],
      svg: '<svg viewBox="0 0 96 72" aria-hidden="true"><rect x="10" y="18" width="76" height="36" rx="16" fill="#1b2228" stroke="#425866" stroke-width="2"/><circle cx="30" cy="36" r="6" fill="#eef5f9"/><circle cx="66" cy="36" r="6" fill="#eef5f9"/></svg>'
    },
    {
      num: 2,
      title: 'TT Gear Motor × 4',
      role: 'Four yellow 1:48 geared DC motors paired Left (Motor B) and Right (Motor A) with aluminum brackets.',
      pins: 'PWMA 5, PWMB 6 · AIN1 7, BIN1 8, STBY 3',
      focus: [0, 0.2, 0],
      svg: '<svg viewBox="0 0 96 72" aria-hidden="true"><rect x="16" y="24" width="16" height="24" rx="3" fill="#b8c4cc"/><rect x="32" y="21" width="46" height="30" rx="5" fill="#f2bf3f" stroke="#a67a14" stroke-width="2"/><circle cx="66" cy="36" r="7" fill="#eef5f9"/></svg>'
    },
    {
      num: 3,
      title: 'IR Line Tracker × 1',
      role: 'Three ITR20001 infrared emitter/receiver pairs mounted under the front nose to sense black tape.',
      pins: 'Analog L = A2, M = A1, R = A0 (250–850 on tape)',
      focus: [0.95, 0.12, 0],
      svg: '<svg viewBox="0 0 96 72" aria-hidden="true"><rect x="26" y="12" width="44" height="48" rx="4" fill="#182026" stroke="#425866" stroke-width="2"/><circle cx="56" cy="22" r="4" fill="#111" stroke="#63d8ff"/><circle cx="56" cy="36" r="4" fill="#111" stroke="#63d8ff"/><circle cx="56" cy="50" r="4" fill="#111" stroke="#63d8ff"/></svg>'
    },
    {
      num: 4,
      title: '65mm Robot Wheel × 4',
      role: 'Treaded rubber tires on yellow 5-spoke hubs press-fit onto the dual-flat motor shafts.',
      pins: 'Track width 13 cm · 255 PWM ≈ 50 cm/s',
      focus: [0, 0.35, 0],
      svg: '<svg viewBox="0 0 96 72" aria-hidden="true"><circle cx="48" cy="36" r="24" fill="#1d2227"/><circle cx="48" cy="36" r="16" fill="#f2bf3f"/><circle cx="48" cy="36" r="5" fill="#b38214"/></svg>'
    },
    {
      num: 5,
      title: 'M3×40 Brass Standoff × 6',
      role: 'Six hexagonal copper-brass pillars separate the lower motor bay from the upper electronics deck.',
      pins: 'M3 × 6 mm screws top & bottom',
      focus: [0, 0.65, 0],
      svg: '<svg viewBox="0 0 96 72" aria-hidden="true"><g fill="#c99c42" stroke="#85621e"><rect x="22" y="14" width="10" height="44" rx="2"/><rect x="43" y="14" width="10" height="44" rx="2"/><rect x="64" y="14" width="10" height="44" rx="2"/></g></svg>'
    },
    {
      num: 6,
      title: 'Top Chassis Plate × 1',
      role: 'Upper acrylic platform supporting the UNO R3 stack, battery pack, and front pan-tilt mast.',
      pins: 'Deck clearance ~4.5 cm · 11 cm rear height',
      focus: [0, 0.9, 0],
      svg: '<svg viewBox="0 0 96 72" aria-hidden="true"><rect x="8" y="16" width="80" height="40" rx="16" fill="#1f272e" stroke="#4d6675" stroke-width="2"/><circle cx="28" cy="36" r="6" fill="#eef5f9"/><circle cx="68" cy="36" r="6" fill="#eef5f9"/></svg>'
    },
    {
      num: 7,
      title: 'ELEGOO UNO R3 × 1',
      role: 'ATmega328P microcontroller brain running the 9600-baud JSON command parser and PWM drivers.',
      pins: 'USB Type-B · Serial TX/RX (D0/D1)',
      focus: [-0.05, 1.05, 0],
      svg: '<svg viewBox="0 0 96 72" aria-hidden="true"><rect x="16" y="16" width="64" height="40" rx="3" fill="#161c22" stroke="#4c6473" stroke-width="2"/><rect x="10" y="22" width="12" height="12" fill="#d0dbe2"/><rect x="48" y="30" width="14" height="14" fill="#2d3740"/></svg>'
    },
    {
      num: 8,
      title: 'SmartCar-Shield V1.1 × 1',
      role: 'Keyed expansion shield with TB6612FNG motor driver, WS2812 RGB LED (pin 4), and Upload/Cam switch.',
      pins: 'Slide switch to Upload before flashing UNO',
      focus: [-0.05, 1.24, 0],
      svg: '<svg viewBox="0 0 96 72" aria-hidden="true"><rect x="16" y="16" width="64" height="40" rx="3" fill="#182026" stroke="#63d8ff" stroke-width="1.5"/><rect x="26" y="22" width="14" height="8" fill="#eef4f7"/><rect x="44" y="22" width="14" height="8" fill="#eef4f7"/><rect x="26" y="36" width="14" height="8" fill="#eef4f7"/><rect x="20" y="46" width="8" height="6" fill="#d94b41"/></svg>'
    },
    {
      num: 9,
      title: 'GY-521 Module × 1',
      role: '6-axis MPU6050 gyroscope + accelerometer plugs into the shield so the car tracks yaw drift and detects pickup.',
      pins: 'I²C SDA/SCL (A4/A5) · Address 0x68',
      focus: [-0.05, 1.48, 0.14],
      svg: '<svg viewBox="0 0 96 72" aria-hidden="true"><polygon points="18,32 54,14 78,28 42,46" fill="#1d80e0" stroke="#76c4ff" stroke-width="1.8"/><rect x="42" y="24" width="14" height="12" transform="rotate(-24 49 30)" fill="#182026"/><g stroke="#cfd8df" stroke-width="2.2"><line x1="26" y1="38" x2="26" y2="54"/><line x1="34" y1="42" x2="34" y2="58"/><line x1="42" y1="46" x2="42" y2="62"/></g></svg>'
    },
    {
      num: 10,
      title: '7.4V Battery Box × 1',
      role: 'Dual-cell Li-ion battery pack with inline power switch mounted on the rear deck.',
      pins: 'Powers TB6612 VM + 5V regulator',
      focus: [-0.88, 1.18, 0],
      svg: '<svg viewBox="0 0 96 72" aria-hidden="true"><rect x="16" y="18" width="64" height="36" rx="5" fill="#1e252c" stroke="#4d606e" stroke-width="2"/><text x="48" y="40" fill="#d7e3eb" font-family="monospace" font-size="10" text-anchor="middle">7.4V</text></svg>'
    },
    {
      num: 11,
      title: 'SG90 Servo + HC-SR04 × 1',
      role: 'Blue pan servo sweeps the ultrasonic distance sensor 10°–170° to measure echoes from walls.',
      pins: 'Servo pin 10 · TRIG 13, ECHO 12',
      focus: [1.0, 1.32, 0],
      svg: '<svg viewBox="0 0 96 72" aria-hidden="true"><rect x="20" y="14" width="56" height="24" rx="3" fill="#1a74b8"/><circle cx="34" cy="26" r="8" fill="#dce5ec" stroke="#4a5b66" stroke-width="1.5"/><circle cx="62" cy="26" r="8" fill="#dce5ec" stroke="#4a5b66" stroke-width="1.5"/><rect x="36" y="42" width="24" height="18" rx="3" fill="#1c6fd6"/></svg>'
    },
    {
      num: 12,
      title: 'ESP32-WROVER Camera × 1',
      role: 'Creates the ELEGOO-xxxx Wi-Fi AP, streams live MJPEG video, and relays TCP port 100 JSON frames to the UNO.',
      pins: 'Wi-Fi TCP :100 · Tilt servo pin 11',
      focus: [1.0, 1.85, 0],
      svg: '<svg viewBox="0 0 96 72" aria-hidden="true"><rect x="30" y="8" width="36" height="54" rx="4" fill="#182026" stroke="#63d8ff" stroke-width="1.5"/><circle cx="48" cy="24" r="8" fill="#0d1116" stroke="#c89342" stroke-width="2"/><rect x="38" y="46" width="20" height="10" fill="#eef4f7"/></svg>'
    }
  ];

  const canvas = document.getElementById('rc-asm-canvas');
  const slider = document.getElementById('rc-asm-slider');
  const prevBtn = document.getElementById('rc-asm-prev');
  const nextBtn = document.getElementById('rc-asm-next');
  const stepOut = document.getElementById('rc-asm-step');
  const explodeBtn = document.getElementById('rc-asm-explode');
  const resetBtn = document.getElementById('rc-asm-reset');
  const card = document.getElementById('rc-asm-card');
  const cardToggle = document.getElementById('rc-asm-card-toggle');
  const cardArt = document.getElementById('rc-asm-part-art');
  const cardTitle = document.getElementById('rc-asm-part-title');
  const cardRole = document.getElementById('rc-asm-part-role');
  const cardPins = document.getElementById('rc-asm-part-pins');
  const fallbackEl = document.getElementById('rc-asm-fallback');

  let activeStep = 9;
  let exploded = false;
  let booted = false;
  let stepAnim = 0;
  let onResetCamera = null;

  function updateCard() {
    const info = STEPS[activeStep - 1];
    if (slider) slider.value = String(activeStep);
    if (stepOut) stepOut.textContent = activeStep + ' / ' + STEPS.length;
    if (prevBtn) prevBtn.disabled = activeStep <= 1;
    if (nextBtn) nextBtn.disabled = activeStep >= STEPS.length;
    if (cardArt) cardArt.innerHTML = info.svg;
    if (cardTitle) cardTitle.textContent = info.title;
    if (cardRole) cardRole.textContent = info.role;
    if (cardPins) cardPins.textContent = info.pins;
  }

  function applyStep(resetAnim) {
    updateCard();
    if (resetAnim) stepAnim = 0;
    if (fallbackEl && !fallbackEl.hidden) showFallback();
  }

  if (slider) {
    slider.addEventListener('input', () => {
      activeStep = Math.max(1, Math.min(STEPS.length, Number(slider.value) || 1));
      applyStep(true);
    });
  }
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (activeStep > 1) { activeStep--; applyStep(true); }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (activeStep < STEPS.length) { activeStep++; applyStep(true); }
    });
  }
  if (explodeBtn) {
    explodeBtn.addEventListener('click', () => {
      exploded = !exploded;
      explodeBtn.setAttribute('aria-pressed', String(exploded));
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (onResetCamera) onResetCamera();
    });
  }

  function showFallback(reason) {
    if (canvas) canvas.hidden = true;
    if (fallbackEl) {
      fallbackEl.hidden = false;
      fallbackEl.innerHTML =
        '<div class="rc-asm-fallback-card">' +
        '<strong>Step ' + activeStep + ' of ' + STEPS.length + ': ' + STEPS[activeStep - 1].title + '</strong>' +
        '<p>' + STEPS[activeStep - 1].role + '</p>' +
        '<p class="rc-note">' + (reason || 'Interactive 3D view unavailable in this browser context; step controls still update the part card.') + '</p>' +
        '</div>';
    }
  }

  function buildRobotModel() {
    const matAcrylic = new THREE.MeshStandardMaterial({ color: 0x1e2429, roughness: 0.42, metalness: 0.12 });
    const matMotor = new THREE.MeshStandardMaterial({ color: 0xf2bf3f, roughness: 0.45, metalness: 0.05 });
    const matTire = new THREE.MeshStandardMaterial({ color: 0x1a1e22, roughness: 0.85, metalness: 0.05 });
    const matBrass = new THREE.MeshStandardMaterial({ color: 0xc99c42, roughness: 0.28, metalness: 0.78 });
    const matPcbDark = new THREE.MeshStandardMaterial({ color: 0x141b20, roughness: 0.55, metalness: 0.18 });
    const matPcbBlue = new THREE.MeshStandardMaterial({ color: 0x1874d2, roughness: 0.45, metalness: 0.15 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xeef4f8, roughness: 0.4, metalness: 0.08 });
    const matSilver = new THREE.MeshStandardMaterial({ color: 0xc8d4dc, roughness: 0.25, metalness: 0.8 });
    const matServo = new THREE.MeshStandardMaterial({ color: 0x1c6fd6, roughness: 0.45, metalness: 0.1 });
    const matCopper = new THREE.MeshStandardMaterial({ color: 0xc88d32, roughness: 0.4, metalness: 0.6 });

    function plateMesh(y, thickness) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.55, thickness, 1.5), matAcrylic);
      body.position.y = y;
      const frontCap = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, thickness, 24), matAcrylic);
      frontCap.position.set(1.25, y, 0);
      const backCap = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, thickness, 24), matAcrylic);
      backCap.position.set(-1.25, y, 0);
      g.add(body, frontCap, backCap);
      return g;
    }

    const steps = [];

    // 1. Bottom Plate
    const s1 = plateMesh(0.28, 0.06);
    steps.push({ group: s1, baseY: 0, dropY: 0.65, explodeOffset: [0, -0.45, 0] });

    // 2. 4x TT Gear Motors
    const s2 = new THREE.Group();
    [[-0.78, -0.52], [-0.78, 0.52], [0.78, -0.52], [0.78, 0.52]].forEach(([x, z]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.24), matMotor);
      m.position.set(x, 0.14, z);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.22), matSilver);
      cap.position.set(x - Math.sign(x) * 0.36, 0.14, z);
      s2.add(m, cap);
    });
    steps.push({ group: s2, baseY: 0, dropY: 0.75, explodeOffset: [0, -0.22, 0] });

    // 3. 3-Channel IR Line Tracker
    const s3 = new THREE.Group();
    const irBoard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.56), matPcbDark);
    irBoard.position.set(1.38, 0.18, 0);
    s3.add(irBoard);
    [-0.18, 0, 0.18].forEach((z) => {
      const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 12), matWhite);
      eye.position.set(1.4, 0.14, z);
      s3.add(eye);
    });
    steps.push({ group: s3, baseY: 0, dropY: 0.65, explodeOffset: [0.45, -0.15, 0] });

    // 4. 4x Wheels
    const s4 = new THREE.Group();
    [[-0.78, -0.9], [-0.78, 0.9], [0.78, -0.9], [0.78, 0.9]].forEach(([x, z]) => {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 24), matTire);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(x, 0.14, z);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.3, 18), matMotor);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(x, 0.14, z);
      s4.add(tire, hub);
    });
    steps.push({ group: s4, baseY: 0, dropY: 0.75, explodeOffset: [0, -0.1, 0] });

    // 5. 6x Brass Standoffs
    const s5 = new THREE.Group();
    [[-1.05, -0.58], [-1.05, 0.58], [0, -0.62], [0, 0.62], [1.05, -0.58], [1.05, 0.58]].forEach(([x, z]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 6), matBrass);
      post.position.set(x, 0.59, z);
      s5.add(post);
    });
    steps.push({ group: s5, baseY: 0, dropY: 0.65, explodeOffset: [0, 0.15, 0] });

    // 6. Top Plate
    const s6 = plateMesh(0.9, 0.06);
    steps.push({ group: s6, baseY: 0, dropY: 0.75, explodeOffset: [0, 0.38, 0] });

    // 7. ELEGOO UNO R3
    const s7 = new THREE.Group();
    const unoPcb = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.04, 0.68), matPcbDark);
    unoPcb.position.set(-0.04, 0.98, 0);
    const usbPort = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.16), matSilver);
    usbPort.position.set(-0.46, 1.06, -0.16);
    const dcJack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.14), matTire);
    dcJack.position.set(-0.46, 1.05, 0.18);
    s7.add(unoPcb, usbPort, dcJack);
    steps.push({ group: s7, baseY: 0, dropY: 0.75, explodeOffset: [0, 0.62, 0] });

    // 8. SmartCar-Shield V1.1
    const s8 = new THREE.Group();
    const shPcb = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.04, 0.72), matPcbDark);
    shPcb.position.set(-0.04, 1.24, 0);
    s8.add(shPcb);
    [[-0.22, -0.18], [-0.22, 0.18], [0.12, -0.18], [0.12, 0.18], [0.3, 0]].forEach(([x, z]) => {
      const jst = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.18), matWhite);
      jst.position.set(x, 1.29, z);
      s8.add(jst);
    });
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.1), new THREE.MeshStandardMaterial({ color: 0xd94b41, roughness: 0.4 }));
    sw.position.set(-0.4, 1.29, 0.25);
    s8.add(sw);
    steps.push({ group: s8, baseY: 0, dropY: 0.9, explodeOffset: [0, 0.95, 0] });

    // 9. GY-521 (MPU6050) Module (Iconic blue board descending onto the shield!)
    const s9 = new THREE.Group();
    const gyPcb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.36), matPcbBlue);
    gyPcb.position.set(0.24, 1.4, 0.2);
    const gyChip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.1), matPcbDark);
    gyChip.position.set(0.24, 1.43, 0.2);
    s9.add(gyPcb, gyChip);
    for (let i = 0; i < 4; i++) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8), matSilver);
      pin.position.set(0.14, 1.33, 0.08 + i * 0.08);
      s9.add(pin);
    }
    steps.push({ group: s9, baseY: 0, dropY: 0.85, explodeOffset: [0, 1.38, 0] });

    // 10. 7.4V Battery Box
    const s10 = new THREE.Group();
    const batt = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.38, 0.82), matTire);
    batt.position.set(-1.12, 1.12, 0);
    s10.add(batt);
    steps.push({ group: s10, baseY: 0, dropY: 0.75, explodeOffset: [-0.45, 0.75, 0] });

    // 11. SG90 Servo + HC-SR04 Ultrasonic
    const s11 = new THREE.Group();
    const servo = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.18), matServo);
    servo.position.set(1.16, 1.06, 0);
    const usBoard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.62), matPcbBlue);
    usBoard.position.set(1.28, 1.38, 0);
    const eyeL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 18), matSilver);
    eyeL.rotation.z = Math.PI / 2;
    eyeL.position.set(1.36, 1.38, -0.17);
    const eyeR = eyeL.clone();
    eyeR.position.z = 0.17;
    s11.add(servo, usBoard, eyeL, eyeR);
    steps.push({ group: s11, baseY: 0, dropY: 0.85, explodeOffset: [0.35, 0.85, 0] });

    // 12. ESP32-WROVER-Camera V1.4
    const s12 = new THREE.Group();
    const camBoard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.38), matPcbDark);
    camBoard.position.set(1.24, 1.84, 0);
    const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 16), matCopper);
    camLens.rotation.z = Math.PI / 2;
    camLens.position.set(1.3, 1.94, 0);
    const camPort = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.16), matWhite);
    camPort.position.set(1.28, 1.66, 0);
    s12.add(camBoard, camLens, camPort);
    steps.push({ group: s12, baseY: 0, dropY: 0.9, explodeOffset: [0.45, 1.25, 0] });

    return steps;
  }

  function boot() {
    if (booted) return;
    booted = true;
    updateCard();
    if (!canvas) { showFallback(); return; }

    let sceneApi;
    try {
      sceneApi = createScene(canvas, { THREE, fov: 38, clearColor: 0x72b4f6, maxDpr: 2 });
    } catch (err) {
      showFallback('WebGL 3D rendering is not available here.');
      return;
    }

    const { renderer, scene, camera, syncSize } = sceneApi;
    camera.position.set(3.2, 2.5, 3.6);
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.target.set(0, 0.8, 0);
    controls.minDistance = 1.8;
    controls.maxDistance = 8.5;

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const keyLight = new THREE.DirectionalLight(0xfff6e5, 1.25);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xa8d8ff, 0.65);
    fillLight.position.set(-4, 3, -3);
    scene.add(fillLight);

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);
    const steps = buildRobotModel();
    steps.forEach((s) => modelGroup.add(s.group));

    let lastTime = performance.now();
    onResetCamera = () => {
      camera.position.set(3.2, 2.5, 3.6);
      controls.target.set(0, 0.8, 0);
      controls.update();
    };

    function tick() {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      stepAnim = Math.min(1, stepAnim + dt * 1.45);
      const bob = Math.sin(now * 0.0032) * 0.06;

      steps.forEach((s, idx) => {
        const stepNum = idx + 1;
        const visible = exploded || stepNum <= activeStep;
        s.group.visible = visible;
        if (!visible) return;
        const ex = exploded ? s.explodeOffset : [0, 0, 0];
        let yDrop = 0;
        if (!exploded && stepNum === activeStep) {
          const ease = 1 - Math.pow(1 - stepAnim, 3);
          yDrop = (1 - ease) * s.dropY + bob * 0.6;
        }
        s.group.position.set(ex[0], s.baseY + ex[1] + yDrop, ex[2]);
      });

      syncSize();
      controls.update();
      renderer.render(scene, camera);
    }

    if (window.SimKit && window.SimKit.loop) {
      window.SimKit.loop(tick, { el: canvas });
    } else {
      const raf = () => { tick(); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  if (cardToggle && card) {
    cardToggle.addEventListener('click', () => {
      const collapsed = card.classList.toggle('is-collapsed');
      cardToggle.setAttribute('aria-expanded', String(!collapsed));
      cardToggle.textContent = collapsed ? '‹' : '›';
    });
  }

  updateCard();

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        boot();
      }
    }, { rootMargin: '260px 0px' });
    observer.observe(root);
  } else {
    boot();
  }
}
