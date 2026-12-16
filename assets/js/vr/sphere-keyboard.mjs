import { keyboardKey, keyboardRows } from './sphere-reader.mjs';

export function createKeyboard(T, parent, commit) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 700;
  const ctx = canvas.getContext('2d');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(new T.PlaneGeometry(1.68, 0.98),
    new T.MeshBasicMaterial({ map, toneMapped: false, depthTest: false, transparent: true }));
  mesh.renderOrder = 100;
  parent.add(mesh);
  let field, value, shift;
  function paint() {
    ctx.fillStyle = '#09192b';
    ctx.fillRect(0, 0, 1200, 700);
    ctx.font = 'bold 42px system-ui';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#89ffee';
    ctx.fillText(value.slice(-38) + '│', 600, 65, 1150);
    keyboardRows(shift).forEach((keys, row) => keys.forEach((key, col) => {
      const w = 1200 / keys.length;
      ctx.fillStyle = key === 'Done' ? '#087566' : '#243e58';
      ctx.fillRect(w * col + 4, 104 + row * 100, w - 8, 92);
      ctx.fillStyle = 'white';
      ctx.fillText(key, w * (col + 0.5), 165 + row * 100);
    }));
    map.needsUpdate = true;
  }
  function close() { mesh.visible = false; field = null; }
  close();
  function open(input, point) {
    field = input;
    value = field.value;
    shift = false;
    mesh.position.copy(point).normalize().multiplyScalar(1.65);
    mesh.lookAt(parent.getWorldPosition(new T.Vector3()));
    mesh.visible = true;
    paint();
  }
  mesh.userData.action = hit => {
    const key = keyboardKey(keyboardRows(shift), hit.uv.x, hit.uv.y);
    if (!key || !field) return;
    if (key === 'Cancel') return close();
    if (key === 'Done') {
      const input = field;
      close();
      if (input.isConnected) commit(input, value);
      return;
    }
    if (key === 'Shift') shift = !shift;
    else if (key === 'Delete') value = Array.from(value).slice(0, -1).join('');
    else if (field.maxLength < 0 || value.length < field.maxLength) value += key === 'Space' ? ' ' : key;
    paint();
  };
  return { mesh, open, close };
}
