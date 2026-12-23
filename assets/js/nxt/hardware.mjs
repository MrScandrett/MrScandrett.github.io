// Pure models of the original LEGO Mindstorms NXT kit (no DOM). The Hardware lab draws these.
// Figures are typical published values for the 2006 kit, not measurements of one robot:
// every sensor and motor differs a little, which is the reason to calibrate.
export const SPEC = {
  motorPorts: 3, sensorPorts: 4,
  motorNoLoadRpm: 170, motorStallNcm: 50, motorRatedVolts: 9, // NXT servo motor at 9 V
  encoderStepDeg: 1,                                         // 360 counts per output revolution
  firmwarePowerMax: 100, labPowerMax: 60, labMoveMax: 720,     // the lab's own classroom limits
  ultrasonicMaxCm: 255, ultrasonicAccuracyCm: 3, ultrasonicHalfBeamDeg: 15, ultrasonicMinCm: 6,
  soundMaxDb: 90,
  lcd: {width: 100, height: 64, cols: 16, rows: 8},
  toneMinHz: 200, toneMaxHz: 14000, labToneMaxHz: 2000,
};
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Servo motor on a battery. Power is the PWM duty (%); load is the torque at the output (N·cm). */
export function motorModel({power = 35, volts = 9, loadNcm = 0} = {}) {
  const duty = clamp(Math.abs(power), 0, SPEC.firmwarePowerMax) / 100;
  const effective = volts * duty;
  const noLoad = SPEC.motorNoLoadRpm * effective / SPEC.motorRatedVolts;
  const stall = SPEC.motorStallNcm * effective / SPEC.motorRatedVolts;
  const stalled = loadNcm > 0 && loadNcm >= stall;
  const rpm = stalled ? 0 : noLoad * (1 - loadNcm / Math.max(stall, 1e-9));
  return {
    rpm: Math.round(rpm), degPerSec: Math.round(rpm * 6), stalled,
    stallNcm: Math.round(stall * 10) / 10,
    labLimited: Math.abs(power) > SPEC.labPowerMax,
    // A 720° move (the lab's longest) at this speed.
    longestMoveSec: rpm > 0 ? Math.round(SPEC.labMoveMax / (rpm * 6) * 10) / 10 : Infinity,
  };
}

/** Touch sensor: a switch on a resistor divider. Raw 10-bit values the firmware turns into 0/1. */
export function touchModel(pressed) {
  return {pressed: !!pressed, raw: pressed ? 183 : 1023, value: pressed ? 1 : 0};
}

// Reflectance under the light sensor's RED floodlight. Red and yellow read like white.
export const SURFACES = {
  white: {label: 'White mat', red: .85},
  gray: {label: 'Gray tile', red: .45},
  black: {label: 'Black tape', red: .05},
  red: {label: 'Red paper', red: .8},
  yellow: {label: 'Yellow paper', red: .8},
  green: {label: 'Green paper', red: .2},
  blue: {label: 'Blue paper', red: .15},
};
/** Light sensor reading (%). Floodlight on = reflected light; off = ambient only. */
export function lightModel({surface = 'white', floodlight = true, ambient = 30, heightMm = 8} = {}) {
  const r = (SURFACES[surface] || SURFACES.white).red;
  const h = clamp(heightMm, 1, 60);
  // The LED and phototransistor sit side by side: too close and the spot misses the sensor,
  // too far and the reflected spot spreads out (roughly inverse-square).
  const reach = h < 4 ? .55 + h * .1 : h <= 10 ? 1 : (10 / h) ** 2;
  const ambientPart = clamp(ambient, 0, 100) * (floodlight ? .18 : .55) * (.4 + .6 * r);
  const flood = floodlight ? 38 * r * reach : 0;
  return {percent: Math.round(clamp(22 + flood + ambientPart, 0, 100)), reach: Math.round(reach * 100)};
}

// A-weighting at a few frequencies (IEC 61672, rounded). dBA ignores low rumble like the ear does.
export const A_WEIGHT = {100: -19.1, 250: -8.6, 500: -3.2, 1000: 0, 2000: 1.2, 4000: 1};
/** Sound sensor. Source level is measured 30 cm away; the sensor reads 0–100% for roughly 50–90 dB. */
export function soundModel({sourceDb = 70, distanceM = .3, hz = 1000, weighting = 'dBA'} = {}) {
  const atSensor = sourceDb - 20 * Math.log10(clamp(distanceM, .05, 20) / .3);
  const weighted = weighting === 'dBA' ? atSensor + (A_WEIGHT[hz] ?? 0) : atSensor;
  const percent = Math.round(clamp((weighted - 50) / 40 * 100, 3, 100));
  return {db: Math.round(atSensor), weightedDb: Math.round(weighted), percent, saturated: weighted >= SPEC.soundMaxDb};
}

export const TARGETS = {
  wall: {label: 'Flat wall', reachCm: 255},
  box: {label: 'Cardboard box', reachCm: 180},
  ball: {label: 'Small ball', reachCm: 70},
  fabric: {label: 'Soft fabric', reachCm: 40},
};
/**
 * Ultrasonic sensor: one echo, 0–255 cm. jitter in [-1, 1] stands in for the ±3 cm scatter
 * (the page passes a random number; tests pass 0).
 */
export function ultrasonicModel({distanceCm = 50, offAxisDeg = 0, tiltDeg = 0, target = 'wall', jitter = 0} = {}) {
  const t = TARGETS[target] || TARGETS.wall;
  if (Math.abs(offAxisDeg) > SPEC.ultrasonicHalfBeamDeg) return {reading: 255, echo: false, why: 'outside the ~30° beam'};
  if (Math.abs(tiltDeg) > 40) return {reading: 255, echo: false, why: 'the angled surface bounced the sound away'};
  if (distanceCm > t.reachCm || distanceCm > SPEC.ultrasonicMaxCm) return {reading: 255, echo: false, why: 'the echo is too weak to hear'};
  if (distanceCm < SPEC.ultrasonicMinCm) return {reading: 255, echo: false, why: 'too close: the echo returns while the sensor is still sending'};
  const reading = Math.round(clamp(distanceCm + clamp(jitter, -1, 1) * SPEC.ultrasonicAccuracyCm, 0, 254));
  return {reading, echo: true, why: 'echo heard'};
}

/** Round-trip cost of one direct command with a reply. On-brick is a compiled .rxe reading its own ports. */
export const LINKS = {
  usb: {label: 'USB cable', ms: 4},
  bluetooth: {label: 'Bluetooth serial', ms: 60}, // ~30 ms each time the NXT radio switches direction
  brick: {label: 'Program on the brick (.rxe)', ms: 3},
};
export function linkModel({link = 'bluetooth', commandsPerCycle = 2, speedMmS = 150} = {}) {
  const l = LINKS[link] || LINKS.bluetooth;
  const cycleMs = l.ms * Math.max(1, commandsPerCycle);
  return {cycleMs, decisionsPerSec: Math.round(1000 / cycleMs * 10) / 10, mmPerDecision: Math.round(speedMmS * cycleMs / 100) / 10};
}

/** Text the way the NXT LCD shows it: 8 lines of 16 characters (6×8-pixel cells on 100×64). */
export function lcdLines(text) {
  return String(text).split('\n').slice(0, SPEC.lcd.rows).map(line => line.replace(/[^\x20-\x7e]/g, '?').slice(0, SPEC.lcd.cols));
}

/** Tone the brick can play, and what the lab allows for programs. */
export function toneModel(hz) {
  const n = Math.round(Number(hz) || 0);
  return {hz: n, brickCanPlay: n >= SPEC.toneMinHz && n <= SPEC.toneMaxHz, labAllows: n >= SPEC.toneMinHz && n <= SPEC.labToneMaxHz};
}

/** Motor degrees for a point turn of the robot (lab model: 56 mm wheels, 120 mm track). */
export const turnDegrees = (robotDeg, track = 120, wheel = 56) => Math.round(robotDeg * track / wheel);
/** Millimetres a wheel travels for a given number of motor degrees. */
export const travelMm = (deg, wheel = 56) => Math.round(Math.PI * wheel * deg / 360);
