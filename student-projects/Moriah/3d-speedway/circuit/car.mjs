// How a car moves. One idea runs all of it: a tyre can only push so hard, grip × weight, and
// speeding up, braking and turning all share that one push.
import { G, clamp, turn } from './track.mjs';

export const GRIP = { dry: 1.2, wet: 0.72, grass: 0.45 };
export const MPH = 2.23694;
const POWER = 330;       // watts for every kilogram
const DRAG = 0.0012;     // air resistance grows with speed squared
const WHEELBASE = 2.7;

export const createCar = (x = 0, z = 0, h = 0) => ({ x, z, h, v: 0, side: 0, yaw: 0, wheel: 0, slip: 0, use: 0, push: 0, pull: 0 });

/** Metres needed to stop: speed squared, over twice the grip times gravity. */
export const stopping = (v, grip) => (v * v) / (2 * grip * G);

/**
 * Move a car on by dt seconds.
 * input: { gas 0…1, brake 0…1, steer -1 (left) … 1 (right) }. road: { grip, grade, drag }.
 */
export function drive(car, input, road, dt) {
  const hold = road.grip * G, speed = Math.abs(car.v);
  // The wheel winds on gently and springs back quickly, so a tap is a nudge.
  const wind = (Math.abs(input.steer) < Math.abs(car.wheel) || input.steer * car.wheel < 0 ? 8 : 3.2) * dt;
  car.wheel += clamp(input.steer - car.wheel, -wind, wind);

  // Full lock asks for slightly more than the tyres can give, so a corner is only as tight as the speed allows.
  const most = Math.min(speed * Math.tan(0.3) / WHEELBASE, 1.08 * hold / Math.max(speed, 1));
  const want = -car.wheel * most * (car.v < 0 ? -1 : 1);
  car.yaw += (want - car.yaw) * Math.min(1, 9 * dt);

  let ask = 0;
  if (input.brake > 0) ask = car.v > 0.4 ? -input.brake * hold : car.v > -5 ? -3 * input.brake : 0;
  else if (input.gas > 0) ask = input.gas * (car.v < 0 ? hold : Math.min(9, POWER / Math.max(car.v, 1)));
  // Turning uses some of the push, so there is less left for the brakes.
  const turning = Math.min(1, Math.abs(car.yaw * car.v) / hold);
  const share = hold * Math.sqrt(1 - (0.75 * turning) ** 2);
  const along = clamp(ask, -share, share);
  const across = Math.sqrt(Math.max(0, hold * hold - along * along));

  // The nose turns first; the car keeps going the way it was until the tyres bring it round.
  const spin = car.yaw * dt, v0 = car.v, s0 = car.side;
  car.h = turn(car.h + spin);
  car.v = v0 * Math.cos(spin) + s0 * Math.sin(spin);
  car.side = s0 * Math.cos(spin) - v0 * Math.sin(spin);
  const slide = Math.abs(car.side);
  car.side -= Math.sign(car.side) * Math.min(slide, across * dt);

  const stopped = input.brake > 0 && car.v > 0 && car.v + along * dt < 0;
  car.v = stopped ? 0 : car.v + along * dt;
  const slow = (DRAG * car.v * car.v + (input.gas || input.brake ? 0.1 : 0.9) + (road.drag || 0)) * dt;
  if (!stopped) car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), slow);
  if (speed > 1 || input.gas) car.v -= G * (road.grade || 0) * dt;

  car.x += (Math.sin(car.h) * car.v + Math.cos(car.h) * car.side) * dt;
  car.z += (Math.cos(car.h) * car.v - Math.sin(car.h) * car.side) * dt;
  car.slip = Math.atan2(car.side, Math.max(4, Math.abs(car.v)));
  car.push = along / hold;                                              // + speeding up, − braking
  car.pull = clamp(-car.yaw * car.v / hold, -1.1, 1.1);                  // + turning right
  car.use = Math.min(1.1, Math.hypot(car.push, car.pull));
  return car;
}
