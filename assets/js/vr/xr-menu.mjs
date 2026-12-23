// The wrist launcher follows the tracked joint or grip. The opened controls
// stay still in world space so the student can lower their arm to aim.
export function createWristMenu(T, scene, camera, actions) {
  const buttons = [];
  const eye = new T.Vector3();
  const direction = new T.Vector3();
  let launcher, owner;
  function button(label, width, run) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#10263b';
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = '#58daca';
    ctx.fillRect(0, 0, 10, 160);
    ctx.fillStyle = 'white';
    ctx.font = 'bold 58px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(label, 256, 100, 470);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(new T.PlaneGeometry(width, width * 160 / 512),
      new T.MeshBasicMaterial({ map, toneMapped: false, depthTest: false, transparent: true, depthWrite: false }));
    mesh.renderOrder = 10000;
    mesh.visible = false;
    mesh.userData.xrAction = run;
    scene.add(mesh);
    return mesh;
  }
  function close() {
    buttons.forEach(b => { b.visible = false; });
  }
  function open() {
    if (launcher) launcher.visible = false;
    if (!buttons.length) {
      for (const [label, run] of actions) buttons.push(button(label, 0.32, () => { close(); run(); }));
    }
    camera.getWorldPosition(eye);
    camera.getWorldDirection(direction).setY(0);
    if (direction.lengthSq() < 0.001) direction.set(0, 0, -1);
    const centre = direction.normalize().multiplyScalar(0.95).add(eye);
    buttons.forEach((b, i) => {
      b.position.copy(centre);
      b.lookAt(eye);
      b.translateX(i % 2 ? 0.17 : -0.17);
      b.position.y += 0.13 - Math.floor(i / 2) * 0.115;
      b.visible = true;
      b.updateMatrixWorld();
    });
  }
  function update(controllers) {
    if (typeof document === 'undefined') return;
    const tracked = controllers.filter(c => c.visible && c.userData.connected);
    owner = tracked.find(c => c.userData.side === 'left') || tracked[0];
    if (!owner) { if (launcher) launcher.visible = false; return; }
    launcher ||= button('Menu', 0.115, open);
    const { hand, grip } = owner.userData;
    const wrist = hand?.joints?.wrist;
    const source = wrist?.visible && hand.visible ? wrist : grip?.visible ? grip : owner;
    source.getWorldPosition(launcher.position);
    launcher.position.y += 0.085;
    launcher.lookAt(camera.getWorldPosition(eye));
    launcher.visible = !buttons[0]?.visible;
    launcher.updateMatrixWorld();
  }
  function targets(controller) {
    if (buttons[0]?.visible) return buttons;
    return launcher?.visible && controller !== owner ? [launcher] : [];
  }
  return { update, targets, open, get active() { return !!buttons[0]?.visible; },
    reset() { close(); if (launcher) launcher.visible = false; } };
}
