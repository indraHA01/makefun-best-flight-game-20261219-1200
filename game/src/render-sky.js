// Dawn sky: a peach-to-teal gradient, the sun low in the east with its glow,
// drifting lantern clouds, far peak silhouettes and a skein of herons.

import { FIELD, PALETTE } from './config.js';
import { project } from './camera.js';
import { angleDelta, clamp } from './random.js';
import { SUN_AZIMUTH } from './world.js';

export function drawSky(ctx, cam, props, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.38, PALETTE.skyMid);
  grad.addColorStop(0.62, '#e8a37c');
  grad.addColorStop(0.74, PALETTE.skyLow);
  grad.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  drawSun(ctx, cam);
  drawFarPeaks(ctx, cam);
  drawClouds(ctx, cam, props, time);
  drawHerons(ctx, cam, time);
}

function drawSun(ctx, cam) {
  const rel = angleDelta(cam.heading, SUN_AZIMUTH);
  if (Math.abs(rel) > 1.5) return;
  const x = FIELD.width / 2 + Math.tan(rel) * 880;
  const y = FIELD.height * 0.52 + cam.pitch * 700;
  const glow = ctx.createRadialGradient(x, y, 10, x, y, 340);
  glow.addColorStop(0, 'rgba(255, 224, 160, 0.95)');
  glow.addColorStop(0.25, PALETTE.sunGlow);
  glow.addColorStop(1, 'rgba(255, 190, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 340, y - 340, 680, 680);
  ctx.beginPath();
  ctx.arc(x, y, 44, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.sunCore;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 52, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 243, 214, 0.65)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** Two ridges of far islands on the horizon, parallaxed by heading. */
function drawFarPeaks(ctx, cam) {
  const layers = [
    { base: 0.565, amp: 46, colour: 'rgba(90, 120, 140, 0.55)', freq: 0.011, phase: 1.7 },
    { base: 0.6, amp: 30, colour: 'rgba(62, 96, 104, 0.7)', freq: 0.017, phase: 4.2 },
  ];
  for (const layer of layers) {
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height);
    for (let x = 0; x <= FIELD.width; x += 32) {
      const worldAngle = cam.heading + (x - FIELD.width / 2) / 880;
      const ridge = Math.abs(Math.sin(worldAngle * 7 + layer.phase)) ** 1.6
        + 0.5 * Math.abs(Math.sin(worldAngle * 13 + layer.phase * 2)) ** 2;
      const y = FIELD.height * layer.base - ridge * layer.amp + cam.pitch * 620;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.closePath();
    ctx.fillStyle = layer.colour;
    ctx.fill();
  }
}

function drawClouds(ctx, cam, props, time) {
  const sorted = props.clouds
    .map((cloud) => ({ cloud, p: project(cam, cloud.x + time * cloud.drift, cloud.y, cloud.z) }))
    .filter((entry) => entry.p && entry.p.z < 3400)
    .sort((a, b) => b.p.z - a.p.z);
  for (const { cloud, p } of sorted) {
    const w = cloud.s * p.scale;
    if (w < 8 || p.x < -w || p.x > FIELD.width + w) continue;
    const alpha = clamp(1.15 - p.z / 3000, 0.18, 0.85);
    ctx.fillStyle = `rgba(255, 236, 214, ${alpha})`;
    for (const [ox, oy, s] of [[0, 0, 1], [-0.42, 0.1, 0.68], [0.44, 0.08, 0.74], [0.1, -0.18, 0.6]]) {
      ctx.beginPath();
      ctx.ellipse(p.x + ox * w, p.y + oy * w * 0.32, w * 0.52 * s, w * 0.17 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = `rgba(246, 160, 110, ${alpha * 0.5})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + w * 0.1, w * 0.5, w * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A loose V of herons crossing the dawn, wings beating. */
function drawHerons(ctx, cam, time) {
  const cx = Math.sin(time * 0.021) * 1500;
  const cz = -900 + Math.cos(time * 0.017) * 700;
  for (let i = 0; i < 7; i += 1) {
    const side = i === 0 ? 0 : (i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2);
    const p = project(cam, cx + side * 26, 210 + Math.sin(time + i) * 4, cz + Math.abs(side) * 20);
    if (!p || p.z > 2200) continue;
    const s = Math.max(2, 7 * p.scale);
    const flap = Math.sin(time * 6 + i * 1.3) * s * 0.55;
    ctx.strokeStyle = 'rgba(23, 48, 60, 0.8)';
    ctx.lineWidth = Math.max(1, s * 0.16);
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y - flap);
    ctx.quadraticCurveTo(p.x - s * 0.3, p.y + s * 0.2, p.x, p.y);
    ctx.quadraticCurveTo(p.x + s * 0.3, p.y + s * 0.2, p.x + s, p.y - flap);
    ctx.stroke();
  }
}
