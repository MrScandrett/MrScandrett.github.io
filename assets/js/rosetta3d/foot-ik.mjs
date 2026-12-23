/* rosetta3d/foot-ik.mjs: bends one leg so its foot reaches a point ("two-bone inverse kinematics").
 * The thigh and shin keep their lengths, so the three joints are a triangle whose sides are all known:
 * the law of cosines gives the knee angle, then the whole leg swings until the foot lands on the target.
 * Works in world space, so it does not care how a rig's bones are turned. Pass THREE in; nothing is allocated per call
 * that matters at two legs a frame. */
export function turnWorld(THREE, bone, q) {
  const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.premultiply(parent.clone().invert().multiply(q).multiply(parent));
  bone.updateMatrixWorld(true);
}

/* `forward` is the way the character faces: a straight leg gives no clue which way a knee bends. */
export function reach(THREE, { thigh, shin, foot }, target, forward) {
  const at = (bone) => bone.getWorldPosition(new THREE.Vector3());
  const hip = at(thigh), knee = at(shin), ankle = at(foot), kept = foot.getWorldQuaternion(new THREE.Quaternion());
  const up = hip.clone().sub(knee), down = ankle.clone().sub(knee), a = up.length(), b = down.length();
  if (!(a > 1e-4 && b > 1e-4)) return;
  const d = Math.min((a + b) * 0.9995, Math.max(Math.abs(a - b) + 1e-3, hip.distanceTo(target)));
  const want = Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - d * d) / (2 * a * b))));
  const axis = new THREE.Vector3().crossVectors(up, down);
  if (axis.length() < 0.03 * a * b) axis.crossVectors(forward, up);   // nearly straight: bend the knee forward
  turnWorld(THREE, shin, new THREE.Quaternion().setFromAxisAngle(axis.normalize(), want - up.angleTo(down)));
  const now = at(foot).sub(hip).normalize(), goal = target.clone().sub(hip).normalize();
  turnWorld(THREE, thigh, new THREE.Quaternion().setFromUnitVectors(now, goal));
  // The foot keeps the angle the animation gave it.
  const turned = foot.getWorldQuaternion(new THREE.Quaternion());
  turnWorld(THREE, foot, kept.multiply(turned.invert()));
}
