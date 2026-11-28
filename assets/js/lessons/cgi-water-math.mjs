/**
 * Pure, DOM-free physics, optics, time-stepping, and practice-check helpers
 * for the CGI Water lesson (`lessons/computer-science/graphics-and-games/cgi-water.html`).
 */

export const DEFAULT_MAX_DT = 0.05;
export const PIPELINE_PHASE_RATE = 0.045 * 60;
export const BASE_DAMPING_FACTOR = 0.05;

/**
 * Clamp a frame delta time (seconds) so stalls or backgrounded tabs cannot
 * cause unstable simulation jumps.
 * @param {number} dtSeconds
 * @param {number} [maxDt=DEFAULT_MAX_DT]
 * @returns {number}
 */
export function clampDt(dtSeconds, maxDt = DEFAULT_MAX_DT) {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return 0;
  return Math.min(dtSeconds, maxDt);
}

/**
 * Advance the 3D ocean shader clock by real elapsed time so wave velocity is
 * identical across 60 Hz, 120 Hz, and slower displays.
 * @param {number} currentTime
 * @param {number} dtSeconds
 * @param {number} waveSpeed
 * @param {boolean} [playing=true]
 * @param {number} [maxDt=DEFAULT_MAX_DT]
 * @returns {number}
 */
export function stepOceanTime(
  currentTime,
  dtSeconds,
  waveSpeed,
  playing = true,
  maxDt = DEFAULT_MAX_DT
) {
  if (!playing) return currentTime;
  const dt = clampDt(dtSeconds, maxDt);
  const speed = Number.isFinite(waveSpeed) ? waveSpeed : 0;
  return currentTime + dt * speed;
}

/**
 * Advance the Phase 3 2D pipeline wave phase by real elapsed time, matching the
 * original 60 fps rate (`0.045` rad/frame = `2.7` rad/s).
 * @param {number} phase
 * @param {number} dtSeconds
 * @param {boolean} [running=true]
 * @param {number} [maxDt=DEFAULT_MAX_DT]
 * @returns {number}
 */
export function stepPipelinePhase(
  phase,
  dtSeconds,
  running = true,
  maxDt = DEFAULT_MAX_DT
) {
  if (!running) return phase;
  return phase + clampDt(dtSeconds, maxDt) * PIPELINE_PHASE_RATE;
}

/**
 * Convert a 60 Hz OrbitControls damping factor into a frame-rate-independent
 * exponential factor for the current `dtSeconds`.
 * @param {number} baseFactor
 * @param {number} dtSeconds
 * @param {number} [referenceFps=60]
 * @returns {number}
 */
export function computeDampingFactor(baseFactor, dtSeconds, referenceFps = 60) {
  const dt = clampDt(dtSeconds);
  if (dt <= 0) return 0;
  const clampedBase = Math.max(0, Math.min(0.9999, baseFactor));
  return 1 - Math.pow(1 - clampedBase, dt * referenceFps);
}

/**
 * Compute the frame-rate-independent OrbitControls auto-rotate angle (radians)
 * matching Three.js OrbitControls (`2 * PI / 60 * autoRotateSpeed * dt`).
 * @param {number} autoRotateSpeed
 * @param {number} dtSeconds
 * @returns {number}
 */
export function computeAutoRotateAngle(autoRotateSpeed, dtSeconds) {
  const dt = clampDt(dtSeconds);
  if (dt <= 0 || !Number.isFinite(autoRotateSpeed)) return 0;
  return ((2 * Math.PI) / 60) * autoRotateSpeed * dt;
}

/**
 * Convert sun elevation and azimuth degrees into a unit Cartesian vector
 * matching `THREE.Vector3.setFromSphericalCoords(1, phi, theta)`.
 * @param {number} elevationDeg
 * @param {number} [azimuthDeg=180]
 * @returns {{ x: number, y: number, z: number, phi: number, theta: number }}
 */
export function sunDirectionFromElevation(elevationDeg, azimuthDeg = 180) {
  const degToRad = Math.PI / 180;
  const phi = (90 - elevationDeg) * degToRad;
  const theta = azimuthDeg * degToRad;
  const sinPhi = Math.sin(phi);
  return {
    x: sinPhi * Math.sin(theta),
    y: Math.cos(phi),
    z: sinPhi * Math.cos(theta),
    phi,
    theta,
  };
}

/**
 * Choose an adaptive WebGL pixel ratio based on smoothed frame render time
 * and whether the sim is currently in ⛶ present mode.
 * @param {object} opts
 * @param {number} opts.currentDpr
 * @param {number} opts.baseDpr
 * @param {number} opts.avgFrameMs
 * @param {boolean} [opts.presentMode=false]
 * @param {number} [opts.presentZoom=1]
 * @returns {number}
 */
export function chooseAdaptivePixelRatio({
  currentDpr,
  baseDpr,
  avgFrameMs,
  presentMode = false,
  presentZoom = 1,
}) {
  const safeBase = Number.isFinite(baseDpr) && baseDpr > 0 ? baseDpr : 1;
  const safeCurrent = Number.isFinite(currentDpr) && currentDpr > 0 ? currentDpr : 1;
  const safeMs = Number.isFinite(avgFrameMs) ? avgFrameMs : 16;

  if (presentMode) {
    const zoomScale = Math.min(Math.max(presentZoom || 1, 1), 1.5);
    const maxPresentDpr = Math.min(safeBase * zoomScale, 1.75);
    if (safeMs > 30) return Math.min(safeCurrent, 1);
    if (safeMs > 22) return Math.min(safeCurrent, Math.min(1.25, maxPresentDpr));
    if (safeMs < 14) return maxPresentDpr;
    return Math.min(safeCurrent, maxPresentDpr);
  }

  const maxNormalDpr = Math.min(safeBase, 1.5);
  if (safeMs > 28) return 1;
  if (safeMs < 14) return maxNormalDpr;
  return Math.min(Math.max(safeCurrent, 1), maxNormalDpr);
}

/**
 * Compute reduced-resolution dimensions for post-processing bloom targets.
 * @param {number} width
 * @param {number} height
 * @param {number} [pixelRatio=1]
 * @param {number} [scale=0.5]
 * @returns {{ width: number, height: number }}
 */
export function computeBloomResolution(width, height, pixelRatio = 1, scale = 0.5) {
  const pr = Number.isFinite(pixelRatio) && pixelRatio > 0 ? pixelRatio : 1;
  const s = Number.isFinite(scale) && scale > 0 ? scale : 0.5;
  return {
    width: Math.max(1, Math.round(width * pr * s)),
    height: Math.max(1, Math.round(height * pr * s)),
  };
}

/**
 * Multi-octave Gerstner-like wave sum used by the Phase 3 pipeline canvases.
 * @param {number} x
 * @param {number} t
 * @returns {number}
 */
export function pipelineWave(x, t) {
  return (
    Math.sin(x * 0.035 + t) +
    0.38 * Math.sin(x * 0.083 - t * 1.6) +
    0.18 * Math.sin(x * 0.16 + t * 0.7)
  );
}

/**
 * Spatial derivative (d/dx) of `pipelineWave(x, t)`.
 * @param {number} x
 * @param {number} t
 * @returns {number}
 */
export function pipelineWaveSlope(x, t) {
  return (
    0.035 * Math.cos(x * 0.035 + t) +
    0.38 * 0.083 * Math.cos(x * 0.083 - t * 1.6) +
    0.18 * 0.16 * Math.cos(x * 0.16 + t * 0.7)
  );
}

/**
 * Compute the RGB normal-map preview channels for the Phase 3 normal panel.
 * @param {number} x
 * @param {number} y
 * @param {number} detail
 * @param {number} phase
 * @returns {[number, number, number]}
 */
export function pipelineNormalRgb(x, y, detail, phase) {
  const n = pipelineWave((x * detail) / 4 + y * 0.3, phase);
  return [80 + n * 45, 128 + n * 35, 205 - n * 25];
}

/**
 * Schlick's approximation for Fresnel reflectance at a dielectric interface.
 * @param {number} cosTheta
 * @param {number} [f0=0.02]
 * @returns {number}
 */
export function schlickFresnel(cosTheta, f0 = 0.02) {
  const clamped = Math.max(0, Math.min(1, cosTheta));
  return f0 + (1 - f0) * Math.pow(1 - clamped, 5);
}

export const PRACTICE_PROBLEMS = [
  { id: 1, correct: 5, tol: 0.1 },
  { id: 2, correct: 32, tol: 1 },
  { id: 3, correct: 10, tol: 0.5 },
];

/**
 * Evaluate a student's numerical answer for one of the practice problems.
 * @param {string|number} rawValue
 * @param {number} correct
 * @param {number} tol
 * @returns {{ status: 'empty'|'ok'|'low'|'high', message: string, showHint: boolean }}
 */
export function checkPracticeAnswer(rawValue, correct, tol) {
  const val = typeof rawValue === 'number' ? rawValue : parseFloat(String(rawValue));
  if (Number.isNaN(val)) {
    return { status: 'empty', message: 'Enter a number.', showHint: false };
  }
  if (Math.abs(val - correct) <= tol) {
    return { status: 'ok', message: '✓ Correct!', showHint: false };
  }
  if (val < correct - tol) {
    return { status: 'low', message: '↑ Too low.', showHint: true };
  }
  return { status: 'high', message: '↓ Too high.', showHint: true };
}
