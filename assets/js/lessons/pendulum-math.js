/* PendulumMath: the exact period of a pendulum at any swing, for the Pendulum lesson.
 * SI units. No page needed: tests/pendulum-math.test.mjs. */
window.PendulumMath = (function () {
  // totalEnergy is measured from the lowest point, in joules.
  function period(length, gravityIn, mass, totalEnergy) {
    const gravity = Math.max(gravityIn, 0.01);
    const T0 = 2 * Math.PI * Math.sqrt(length / gravity);
    // Effective amplitude theta_max from current mechanical energy: E = m*g*L*(1 - cos(theta_max))
    const cosThetaMax = Math.max(-0.999, Math.min(1, 1 - totalEnergy / Math.max(mass * gravity * length, 1e-6)));
    const cosHalf = Math.sqrt(Math.max(1e-6, 0.5 * (1 + cosThetaMax)));
    // Arithmetic-Geometric Mean (AGM) for exact complete elliptic integral K(sin(theta_max/2))
    let a = 1, b = cosHalf;
    for (let i = 0; i < 4; i++) {
      const nextA = 0.5 * (a + b);
      b = Math.sqrt(a * b);
      a = nextA;
    }
    return T0 / a;
  }

  return { period: period };
})();
