// One movable study model. Factories supply a fresh, centred object in metres
// sharing geometry and materials with the exhibit. Never move the exhibit itself.
export function createInspector(T, scene) {
  const hands = new Map();
  let model, start;
  const position = c => c.getWorldPosition(new T.Vector3());
  const rotation = c => c.getWorldQuaternion(new T.Quaternion());

  function pose() {
    const [a, b] = hands.keys();
    const point = position(a);
    if (!b) return { point, rotation: rotation(a) };
    const other = position(b);
    const axis = other.clone().sub(point);
    return { point: point.lerp(other, 0.5), length: axis.length(), axis: axis.normalize() };
  }

  function anchor() {
    if (!hands.size) return;
    start = { ...pose(), centre: model.position.clone(), orientation: model.quaternion.clone(), size: model.scale.x };
  }

  function grab(controller, target, gesture) {
    if (!target || hands.has(controller)) return false;
    if (!hands.size && target !== model) {
      if (!target.userData.inspect) return false;
      clear();
      model = target.userData.inspect();
      model.position.copy(position(controller)).add(
        new T.Vector3(0, 0, -0.42).applyQuaternion(rotation(controller))
      );
      scene.add(model);
    }
    if (!model) return false;
    hands.set(controller, gesture);
    anchor();
    return true;
  }

  function update() {
    if (!hands.size) return;
    const now = pose();
    let size = start.size;
    let delta;
    if (hands.size === 2) {
      if (now.length < 0.04) return;
      if (start.length < 0.04) { anchor(); return; }
      size = T.MathUtils.clamp(start.size * now.length / start.length, 0.3, 3);
      delta = new T.Quaternion().setFromUnitVectors(start.axis, now.axis);
    } else {
      delta = now.rotation.multiply(start.rotation.clone().invert());
    }
    model.position.copy(start.centre).sub(start.point).multiplyScalar(size / start.size)
      .applyQuaternion(delta).add(now.point);
    model.quaternion.copy(delta).multiply(start.orientation);
    model.scale.setScalar(size);
    model.updateMatrixWorld(true);
  }

  function release(controller, gesture) {
    if (gesture && hands.get(controller) !== gesture) return;
    if (hands.delete(controller)) anchor();
  }

  function clear() {
    hands.clear();
    model?.removeFromParent();
    model = start = null;
  }

  return { grab, release, clear, update, get model() { return model; }, get held() { return hands.size > 0; } };
}
