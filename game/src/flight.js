// Flight model: throttle, pitch and bank with honest energy — diving buys
// speed, climbing spends it, bank turns the nose, and slow flight stalls.
// Deliberately readable rather than simulated to the rivet: every number a
// pilot feels is named here.

import { PLANE, WORLD } from './config.js';
import { clamp, lerp } from './random.js';
import { heightAt, stripUnder } from './world.js';

export function makePlane(start) {
  return {
    x: start.x, y: start.y, z: start.z,
    heading: start.heading, pitch: 0, bank: 0,
    speed: start.speed, throttle: start.throttle,
    flaps: false, gearDown: true,
    fuel: 100, hull: PLANE.hullMax,
    vy: 0, stalled: false, grounded: false, onWater: false,
    propAngle: 0, shake: 0, splash: 0,
  };
}

/** Forward unit vector (x, y, z) for a heading and pitch. Heading 0 = north. */
export function forwardVector(heading, pitch) {
  const cp = Math.cos(pitch);
  return { x: Math.sin(heading) * cp, y: Math.sin(pitch), z: -Math.cos(heading) * cp };
}

/**
 * Advance the aeroplane one step. `input` is {pitch, roll, throttle, brake}
 * with pitch/roll in [-1, 1]; `wind` is {x, z, gust}. Events (stall, splash,
 * touchdown, crash...) are pushed onto `events` for sound and messages.
 */
export function stepFlight(plane, input, wind, dt, events) {
  const stallSpeed = plane.flaps ? PLANE.stallSpeedFlaps : PLANE.stallSpeed;
  plane.throttle = clamp(plane.throttle + input.throttle * dt * 0.55, 0, 1);
  if (plane.fuel <= 0) plane.throttle = 0;
  plane.fuel = Math.max(0, plane.fuel - dt * (0.12 + plane.throttle * 0.85) * (100 / PLANE.fuelSeconds) * 3.4);

  // Stick: pitch and bank chase the pilot's hands, slower when slow.
  const authority = clamp(plane.speed / 34, 0.35, 1.15);
  const targetPitch = input.pitch * PLANE.maxPitch;
  const targetBank = input.roll * PLANE.maxBank;
  plane.pitch += clamp(targetPitch - plane.pitch, -PLANE.pitchRate * authority * dt, PLANE.pitchRate * authority * dt);
  plane.bank += clamp(targetBank - plane.bank, -PLANE.bankRate * dt, PLANE.bankRate * dt);
  if (Math.abs(input.roll) < 0.05 && !plane.grounded) plane.bank = lerp(plane.bank, 0, dt * 0.55);

  // Energy: engine pushes toward a throttle speed, gravity trades height.
  const engineSpeed = plane.throttle * PLANE.maxSpeed;
  let accel = (engineSpeed - plane.speed) * 0.22 - Math.sin(plane.pitch) * 8.6;
  if (input.brake) accel -= 9;
  if (plane.flaps) accel -= 1.6;
  if (!plane.gearDown) accel += 0.7;
  plane.speed = clamp(plane.speed + accel * dt, 0, PLANE.maxSpeed + 14);

  plane.stalled = !plane.grounded && plane.speed < stallSpeed;
  if (plane.stalled) {
    plane.pitch = lerp(plane.pitch, -0.42, dt * 1.7); // the nose drops by itself
    plane.shake = Math.min(1, plane.shake + dt * 3);
    if (Math.sin(plane.propAngle * 3.1) > 0.985) events.push('stall');
  } else {
    plane.shake = Math.max(0, plane.shake - dt * 2.2);
  }

  // Bank turns the nose; aileron alone on the ground just steers.
  const turn = Math.sin(plane.bank) * PLANE.turnRate * clamp(plane.speed / 40, 0.25, 1.25);
  plane.heading += plane.grounded ? input.roll * dt * clamp(plane.speed / 18, 0, 0.5) : turn * dt;

  const fwd = forwardVector(plane.heading, plane.pitch);
  let vy = fwd.y * plane.speed;
  if (plane.stalled) vy -= (stallSpeed - plane.speed) * 0.85;
  if (plane.flaps && !plane.grounded) vy += 1.1;
  plane.vy = vy;

  plane.x += (fwd.x * plane.speed + wind.x) * dt;
  plane.z += (fwd.z * plane.speed + wind.z) * dt;
  plane.y += vy * dt;
  plane.propAngle += dt * (6 + plane.throttle * 46);
  plane.splash = Math.max(0, plane.splash - dt * 1.6);

  // Soft world edge and ceiling: the delta politely turns you back.
  const edge = WORLD.size / 2;
  plane.x = clamp(plane.x, -edge, edge);
  plane.z = clamp(plane.z, -edge, edge);
  if (plane.y > WORLD.ceiling) { plane.y = WORLD.ceiling; plane.pitch = Math.min(plane.pitch, 0); }

  touchGround(plane, dt, events);
}

/** Landing, ditching and crashing: judged on sink, speed, bank and surface. */
function touchGround(plane, dt, events) {
  const terrain = heightAt(plane.x, plane.z);
  const surface = Math.max(terrain, 0);
  const floor = surface + 2.1;
  if (plane.y > floor) { plane.grounded = false; return; }

  const strip = stripUnder(plane.x, plane.z);
  const onWater = terrain < 0.4 && !strip;
  const sink = -plane.vy;
  const wasAirborne = !plane.grounded;

  if (wasAirborne) {
    const gentle = sink < 4.6 && Math.abs(plane.bank) < 0.34 && plane.speed < 58;
    const firm = sink < 7.5 && Math.abs(plane.bank) < 0.55;
    if (!strip && !onWater) {
      // Terraces and mangrove: never a runway, but a gentle arrival on
      // flat grass is a bent aeroplane, not a wreck.
      plane.hull -= gentle ? 16 : firm ? 38 : 100;
      events.push(plane.hull > 0 ? 'rough' : 'crash');
    } else if (gentle) {
      events.push(onWater ? 'splashdown' : 'touchdown');
      if (onWater) plane.splash = 1;
    } else if (firm) {
      plane.hull -= 22;
      events.push('hard');
      if (onWater) plane.splash = 1;
    } else {
      plane.hull = 0;
      events.push('crash');
    }
    if (plane.hull <= 0) { plane.hull = 0; plane.speed = 0; plane.y = floor; plane.grounded = true; return; }
  }

  plane.y = floor;
  plane.grounded = true;
  plane.onWater = onWater;
  plane.pitch = lerp(plane.pitch, 0.02, dt * 4);
  plane.bank = lerp(plane.bank, 0, dt * 4);
  // Rolling drag: water grips harder than a strip; throttle can still lift off.
  const drag = onWater ? 5.2 : 2.6;
  if (plane.throttle < 0.55) plane.speed = Math.max(0, plane.speed - drag * dt * (1 + plane.speed * 0.04));
  if (plane.speed > PLANE.stallSpeed + 3 && plane.pitch > 0.1) {
    plane.grounded = false;
    plane.y = floor + 1.5;
    events.push('liftoff');
  }
}

/** Compass heading in degrees, 0 = north, clockwise. */
export function headingDegrees(plane) {
  return ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
}
