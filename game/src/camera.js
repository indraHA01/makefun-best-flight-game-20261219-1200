// Chase camera and perspective projection. The camera rides behind and above
// the Tideglass, leaning a little into the bank so turns feel flown, and every
// world point is projected through one honest pinhole.

import { FIELD } from './config.js';
import { forwardVector } from './flight.js';

export const FOCAL = 880; // pixels; a wide, readable field of view

export function makeCamera(plane, time) {
  const back = forwardVector(plane.heading, plane.pitch * 0.55);
  const dist = 30;
  const height = 10.5;
  const shake = plane.shake * 0.5;
  const cam = {
    x: plane.x - back.x * dist + Math.sin(time * 47) * shake,
    y: Math.max(plane.y - back.y * dist + height, 6) + Math.cos(time * 53) * shake,
    z: plane.z - back.z * dist,
    heading: plane.heading,
    pitch: plane.pitch * 0.55 - 0.1,
    roll: plane.bank * 0.32,
  };
  const f = forwardVector(cam.heading, cam.pitch);
  // Right and up from forward, then rolled a touch with the wings.
  let right = { x: Math.cos(cam.heading), y: 0, z: Math.sin(cam.heading) };
  let up = {
    x: right.y * f.z - right.z * f.y,
    y: right.z * f.x - right.x * f.z,
    z: right.x * f.y - right.y * f.x,
  };
  const cr = Math.cos(cam.roll);
  const sr = Math.sin(cam.roll);
  const rolledRight = {
    x: right.x * cr + up.x * sr, y: right.y * cr + up.y * sr, z: right.z * cr + up.z * sr,
  };
  const rolledUp = {
    x: up.x * cr - right.x * sr, y: up.y * cr - right.y * sr, z: up.z * cr - right.z * sr,
  };
  right = rolledRight;
  up = rolledUp;
  return { ...cam, f, right, up };
}

/** Project a world point; null when behind the camera. scale = pixels per metre. */
export function project(cam, x, y, z) {
  const dx = x - cam.x;
  const dy = y - cam.y;
  const dz = z - cam.z;
  const cz = dx * cam.f.x + dy * cam.f.y + dz * cam.f.z;
  if (cz < 2) return null;
  const cx = dx * cam.right.x + dy * cam.right.y + dz * cam.right.z;
  const cy = dx * cam.up.x + dy * cam.up.y + dz * cam.up.z;
  return {
    x: FIELD.width / 2 + (cx / cz) * FOCAL,
    y: FIELD.height / 2 - (cy / cz) * FOCAL,
    z: cz,
    scale: FOCAL / cz,
  };
}

/** Draw a filled polygon from projected points, skipping clipped ones. */
export function poly(ctx, points, fill) {
  if (points.some((p) => !p)) return false;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  return true;
}

/** Mix two hex colours; t=0 gives a, t=1 gives b. Used for dawn fog. */
export function mixColour(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const m = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
}
