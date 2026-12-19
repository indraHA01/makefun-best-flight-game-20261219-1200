// The delta itself: a projected heightfield of terraced islands on mirror
// water, painted far-to-near, then everything that lives on it — landing
// strips with painted numbers, lantern rings, mangroves, coral-roofed
// houses, windmills, the lighthouse, boats and rescue rafts.

import { PALETTE, WORLD } from './config.js';
import { mixColour, poly, project } from './camera.js';
import { clamp, hash2 } from './random.js';
import { LIGHTHOUSE, RAFTS, RINGS, STRIPS, heightAt, sparkleAt } from './world.js';

const GRID_STEP = 48;
const GRID_EXTENT = 1728; // metres each way from the camera

export function drawDelta(ctx, cam, state, props, time) {
  drawTerrain(ctx, cam, time);
  drawStrips(ctx, cam, state);
  drawProps(ctx, cam, props, time);
  drawRafts(ctx, cam, state, time);
  drawRings(ctx, cam, state, time);
  drawCratesAndParticles(ctx, cam, state);
}

function terrainColour(h, slope, x, z, time) {
  if (h < -8) return PALETTE.deepWater;
  if (h < -3.5) return sparkleAt(x, z, time) > 0.6 ? PALETTE.shallowWater : '#1d6f83';
  if (h < -0.6) return sparkleAt(x, z, time) > 0.5 ? PALETTE.mirrorWater : PALETTE.shallowWater;
  if (h < 1.6) return PALETTE.sand;
  if (slope > 0.62) return PALETTE.rock;
  if (h > 52) return PALETTE.peak;
  // Flooded rice terraces: alternating bands of green by height.
  const band = Math.floor(h / 3.2) % 3;
  if (h < 30) return [PALETTE.terraceA, PALETTE.terraceB, PALETTE.terraceC][band];
  return band === 0 ? PALETTE.mangrove : PALETTE.terraceA;
}

function drawTerrain(ctx, cam, time) {
  const originX = Math.round(cam.x / GRID_STEP) * GRID_STEP;
  const originZ = Math.round(cam.z / GRID_STEP) * GRID_STEP;
  const n = Math.floor((GRID_EXTENT * 2) / GRID_STEP);
  const heights = new Float32Array((n + 1) * (n + 1));
  for (let j = 0; j <= n; j += 1) {
    for (let i = 0; i <= n; i += 1) {
      heights[j * (n + 1) + i] = heightAt(originX + (i - n / 2) * GRID_STEP, originZ + (j - n / 2) * GRID_STEP);
    }
  }
  const quads = [];
  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      const x = originX + (i - n / 2) * GRID_STEP;
      const z = originZ + (j - n / 2) * GRID_STEP;
      const dx = x + GRID_STEP / 2 - cam.x;
      const dz = z + GRID_STEP / 2 - cam.z;
      quads.push({ i, j, x, z, dist: dx * dx + dz * dz });
    }
  }
  quads.sort((a, b) => b.dist - a.dist);
  for (const quad of quads) {
    const { i, j, x, z } = quad;
    const h00 = heights[j * (n + 1) + i];
    const h10 = heights[j * (n + 1) + i + 1];
    const h01 = heights[(j + 1) * (n + 1) + i];
    const h11 = heights[(j + 1) * (n + 1) + i + 1];
    const avg = (h00 + h10 + h01 + h11) / 4;
    const slope = Math.max(Math.abs(h10 - h00), Math.abs(h01 - h00)) / GRID_STEP;
    const y = (h) => Math.max(h, 0);
    const points = [
      project(cam, x, y(h00), z),
      project(cam, x + GRID_STEP, y(h10), z),
      project(cam, x + GRID_STEP, y(h11), z + GRID_STEP),
      project(cam, x, y(h01), z + GRID_STEP),
    ];
    if (points.some((p) => !p)) continue;
    if (points.every((p) => p.x < -80 || p.x > 1360 || p.y < -80 || p.y > 800)) continue;
    let colour = terrainColour(avg, slope, x, z, time);
    const fog = clamp((Math.sqrt(quad.dist) - 700) / 1900, 0, 0.82);
    if (fog > 0.02) colour = mixColour(colour.startsWith('#') ? colour : '#2b8a96', PALETTE.horizon, fog);
    // Slight per-quad shading so terraces read as steps, not soup.
    ctx.globalAlpha = 1;
    poly(ctx, points, colour);
    if (avg > 1.6 && slope < 0.62 && quad.dist < 700 * 700) {
      ctx.strokeStyle = 'rgba(23, 80, 60, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      ctx.lineTo(points[1].x, points[1].y);
      ctx.stroke();
    }
  }
}

/** A point offset from a strip centre: along its heading, across it, up. */
function stripPoint(strip, along, across, up = 0.4) {
  const fx = Math.sin(strip.heading);
  const fz = -Math.cos(strip.heading);
  return [strip.x + fx * along - fz * across, strip.elev + up, strip.z + fz * along + fx * across];
}

function drawStrips(ctx, cam, state) {
  const targetId = state.def.id === 'mail' ? ['north', 'east', 'home'][state.mailLeg] : null;
  for (const strip of STRIPS) {
    const halfL = WORLD.stripLength / 2;
    const halfW = WORLD.stripWidth / 2;
    const corners = [
      stripPoint(strip, -halfL, -halfW), stripPoint(strip, halfL, -halfW),
      stripPoint(strip, halfL, halfW), stripPoint(strip, -halfL, halfW),
    ].map((p) => project(cam, p[0], p[1], p[2]));
    if (corners.some((p) => !p)) continue;
    poly(ctx, corners, '#4a4f52');
    // Threshold piano keys and centreline dashes.
    for (const end of [-1, 1]) {
      for (let k = -2; k <= 2; k += 1) {
        const a = stripPoint(strip, end * (halfL - 16), k * 6 - 2, 0.55);
        const b = stripPoint(strip, end * (halfL - 2), k * 6 + 2, 0.55);
        const pa = project(cam, a[0], a[1], a[2]);
        const pb = project(cam, b[0], b[1], b[2]);
        if (pa && pb) {
          ctx.strokeStyle = PALETTE.cream;
          ctx.lineWidth = Math.max(1, 2.4 * pa.scale);
          ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
        }
      }
    }
    for (let along = -halfL + 34; along < halfL - 30; along += 30) {
      const a = stripPoint(strip, along, 0, 0.55);
      const b = stripPoint(strip, along + 15, 0, 0.55);
      const pa = project(cam, a[0], a[1], a[2]);
      const pb = project(cam, b[0], b[1], b[2]);
      if (pa && pb) {
        ctx.strokeStyle = 'rgba(253,246,227,0.9)';
        ctx.lineWidth = Math.max(1, 1.6 * pa.scale);
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
      }
    }
    // Edge lanterns; the mail target strip glows gold.
    const isTarget = strip.id === targetId;
    for (let along = -halfL; along <= halfL; along += 42) {
      for (const side of [-1, 1]) {
        const p3 = stripPoint(strip, along, side * (halfW + 3), 1.6);
        const p = project(cam, p3[0], p3[1], p3[2]);
        if (!p || p.z > 1800) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, clamp(1.5 * p.scale, 1, 5), 0, Math.PI * 2);
        ctx.fillStyle = isTarget ? PALETTE.gold : '#ffe9b8';
        ctx.fill();
      }
    }
    // Name board beside the threshold.
    const boardAt = stripPoint(strip, -halfL + 8, halfW + 16, 5);
    const bp = project(cam, boardAt[0], boardAt[1], boardAt[2]);
    if (bp && bp.z < 900) {
      const size = clamp(11 * bp.scale, 7, 22);
      ctx.font = `700 ${size}px ${'system-ui, sans-serif'}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(13,34,44,0.72)';
      const w = ctx.measureText(strip.name.toUpperCase()).width + 14;
      ctx.fillRect(bp.x - w / 2, bp.y - size, w, size * 1.5);
      ctx.fillStyle = PALETTE.cream;
      ctx.fillText(strip.name.toUpperCase(), bp.x, bp.y + size * 0.32);
    }
  }
}

function drawProps(ctx, cam, props, time) {
  const items = [];
  const push = (kind, obj, x, y, z) => {
    const dx = x - cam.x;
    const dz = z - cam.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < 1700 * 1700) items.push({ kind, obj, x, y, z, d2 });
  };
  for (const t of props.trees) push('tree', t, t.x, t.h, t.z);
  for (const h of props.houses) push('house', h, h.x, h.h, h.z);
  for (const w of props.windmills) push('windmill', w, w.x, w.h, w.z);
  for (const b of props.boats) {
    const bx = b.x + Math.sin(b.heading) * ((time * b.speed) % 160 - 80);
    const bz = b.z - Math.cos(b.heading) * ((time * b.speed) % 160 - 80);
    push('boat', { ...b, bx, bz }, bx, 0, bz);
  }
  push('lighthouse', null, LIGHTHOUSE.x, heightAt(LIGHTHOUSE.x, LIGHTHOUSE.z), LIGHTHOUSE.z);
  items.sort((a, b) => b.d2 - a.d2);
  for (const item of items) {
    const p = project(cam, item.x, item.y, item.z);
    if (!p || p.x < -90 || p.x > 1370 || p.y < -160 || p.y > 820) continue;
    if (item.kind === 'tree') drawTree(ctx, p, item.obj);
    else if (item.kind === 'house') drawHouse(ctx, p, item.obj);
    else if (item.kind === 'windmill') drawWindmill(ctx, p, item.obj, time);
    else if (item.kind === 'boat') drawBoat(ctx, p, item.obj, time);
    else drawLighthouse(ctx, cam, p, time);
  }
}

function drawTree(ctx, p, tree) {
  const s = tree.s * p.scale;
  if (s < 0.35) return;
  ctx.strokeStyle = '#5d4630';
  ctx.lineWidth = Math.max(1, 0.9 * s);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + tree.lean * 10 * s, p.y - 7 * s);
  ctx.stroke();
  const canopy = hash2(Math.round(tree.x), Math.round(tree.z)) > 0.5 ? '#2e6b4f' : '#3d8560';
  ctx.fillStyle = canopy;
  for (const [ox, oy, r] of [[0, -10, 5.2], [-3.6, -7.6, 3.8], [3.6, -7.8, 3.9]]) {
    ctx.beginPath();
    ctx.arc(p.x + (ox + tree.lean * 10) * s, p.y + oy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 201, 77, 0.5)';
  ctx.beginPath();
  ctx.arc(p.x + (2 + tree.lean * 10) * s, p.y - 12 * s, 1.7 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawHouse(ctx, p, house) {
  const s = house.s * p.scale;
  if (s < 0.4) return;
  const w = 13 * s;
  const h = 7.5 * s;
  ctx.fillStyle = '#f3e5c3';
  ctx.fillRect(p.x - w / 2, p.y - h, w, h);
  ctx.fillStyle = house.roof > 0.5 ? PALETTE.coral : '#c75b39';
  ctx.beginPath();
  ctx.moveTo(p.x - w * 0.62, p.y - h);
  ctx.lineTo(p.x, p.y - h - 5.4 * s);
  ctx.lineTo(p.x + w * 0.62, p.y - h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a'; // lit dawn windows
  ctx.fillRect(p.x - w * 0.3, p.y - h * 0.68, 2.2 * s, 2.6 * s);
  ctx.fillRect(p.x + w * 0.12, p.y - h * 0.68, 2.2 * s, 2.6 * s);
}

function drawWindmill(ctx, p, mill, time) {
  const s = p.scale;
  if (s < 0.2) return;
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = Math.max(1.4, 2.2 * s);
  ctx.beginPath();
  ctx.moveTo(p.x - 4 * s, p.y);
  ctx.lineTo(p.x, p.y - 30 * s);
  ctx.lineTo(p.x + 4 * s, p.y);
  ctx.stroke();
  const hubY = p.y - 31 * s;
  const angle = time * 1.5 + mill.phase;
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = Math.max(1.2, 1.7 * s);
  for (let i = 0; i < 3; i += 1) {
    const a = angle + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(p.x, hubY);
    ctx.lineTo(p.x + Math.cos(a) * 15 * s, hubY + Math.sin(a) * 15 * s);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(p.x, hubY, Math.max(1.6, 2 * s), 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.coral;
  ctx.fill();
}

function drawBoat(ctx, p, boat, time) {
  const s = p.scale;
  if (s < 0.25) return;
  ctx.fillStyle = 'rgba(253,246,227,0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 1.4 * s, 11 * s, 1.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = boat.hue > 0.5 ? '#8a5a3b' : '#6e4a35';
  ctx.beginPath();
  ctx.moveTo(p.x - 8 * s, p.y);
  ctx.lineTo(p.x + 8 * s, p.y);
  ctx.lineTo(p.x + 5.4 * s, p.y + 2.6 * s);
  ctx.lineTo(p.x - 5.4 * s, p.y + 2.6 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5d4630';
  ctx.lineWidth = Math.max(1, 0.8 * s);
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 13 * s); ctx.stroke();
  ctx.fillStyle = 'rgba(253, 246, 227, 0.95)';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 13 * s);
  ctx.quadraticCurveTo(p.x + 6.5 * s, p.y - 6 * s, p.x + 0.6 * s, p.y - 1 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 13 * s);
  ctx.lineTo(p.x + 4.4 * s, p.y - 11.6 * s);
  ctx.lineTo(p.x, p.y - 10.4 * s);
  ctx.closePath();
  ctx.fill();
}

function drawLighthouse(ctx, cam, p, time) {
  const s = p.scale;
  if (s < 0.12) return;
  const h = 42 * s;
  const w = 6.4 * s;
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.cream : PALETTE.coral;
    const taper = 1 - i * 0.07;
    ctx.fillRect(p.x - (w * taper) / 2, p.y - (h / 5) * (i + 1), w * taper, h / 5);
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(p.x - w * 0.42, p.y - h - 4.6 * s, w * 0.84, 4.6 * s);
  const lampY = p.y - h - 2.3 * s;
  const beamAngle = time * 0.55;
  const beamLen = 190 * s;
  const grad = ctx.createLinearGradient(p.x, lampY, p.x + Math.cos(beamAngle) * beamLen, lampY + Math.sin(beamAngle) * beamLen * 0.24);
  grad.addColorStop(0, 'rgba(255, 233, 168, 0.5)');
  grad.addColorStop(1, 'rgba(255, 233, 168, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(p.x, lampY);
  ctx.lineTo(p.x + Math.cos(beamAngle) * beamLen, lampY + Math.sin(beamAngle) * beamLen * 0.24 - 12 * s);
  ctx.lineTo(p.x + Math.cos(beamAngle) * beamLen, lampY + Math.sin(beamAngle) * beamLen * 0.24 + 12 * s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p.x, lampY, Math.max(2, 2.6 * s), 0, Math.PI * 2);
  ctx.fillStyle = '#ffe9a8';
  ctx.fill();
}

function drawRafts(ctx, cam, state, time) {
  RAFTS.forEach((raft, index) => {
    const p = project(cam, raft.x, 0, raft.z);
    if (!p || p.z > 2200) return;
    const s = p.scale;
    const done = state.raftsDone[index];
    // Smoke / flare column so the raft reads from altitude.
    for (let i = 0; i < 7; i += 1) {
      const rise = ((time * 9 + i * 13) % 92);
      const sp = project(cam, raft.x + Math.sin(time + i) * 2, rise, raft.z);
      if (!sp) continue;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, clamp((2.4 + rise * 0.06) * sp.scale, 1.5, 17), 0, Math.PI * 2);
      ctx.fillStyle = done ? `rgba(123,228,149,${0.34 - rise / 320})` : `rgba(255,120,80,${0.42 - rise / 300})`;
      ctx.fill();
    }
    ctx.fillStyle = '#8a5a3b';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 17 * s, 4.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = done ? PALETTE.ok : PALETTE.coral;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - 1.6 * s, 13 * s, 3.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Target circle painted on the water.
    ctx.strokeStyle = done ? 'rgba(123,228,149,0.8)' : 'rgba(255,201,77,0.9)';
    ctx.lineWidth = clamp(1.8 * s, 1, 5);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 46 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (p.z < 760) {
      const size = clamp(12 * s, 8, 20);
      ctx.font = `700 ${size}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.cream;
      ctx.fillText(done ? `${raft.name} ✓` : raft.name.toUpperCase(), p.x, p.y - 30 * s - 8);
    }
  });
}

function drawRings(ctx, cam, state, time) {
  const order = RINGS.map((ring, index) => ({ ring, index }))
    .sort((a, b) => Math.hypot(b.ring.x - cam.x, b.ring.z - cam.z) - Math.hypot(a.ring.x - cam.x, a.ring.z - cam.z));
  for (const { ring, index } of order) {
    const isNext = state.def.id === 'rings' && index === state.ringIndex;
    const done = state.def.id === 'rings' && index < state.ringIndex;
    const fx = Math.sin(ring.heading);
    const fz = -Math.cos(ring.heading);
    const rx = -fz;
    const rz = fx;
    const points = [];
    const segments = 36;
    for (let i = 0; i <= segments; i += 1) {
      const a = (i / segments) * Math.PI * 2;
      const ox = rx * Math.cos(a) * WORLD.ringRadius;
      const oz = rz * Math.cos(a) * WORLD.ringRadius;
      const oy = Math.sin(a) * WORLD.ringRadius;
      points.push(project(cam, ring.x + ox, ring.y + oy, ring.z + oz));
    }
    if (points.some((p) => !p)) continue;
    const centre = project(cam, ring.x, ring.y, ring.z);
    const pulse = isNext ? 1 + Math.sin(time * 4.4) * 0.14 : 1;
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = done ? 'rgba(123,228,149,0.4)' : isNext ? PALETTE.ringNext : PALETTE.ringLater;
    ctx.lineWidth = clamp((isNext ? 3.4 : 2.1) * centre.scale * pulse, 1.6, 13);
    ctx.shadowColor = isNext ? 'rgba(255,201,77,0.9)' : 'transparent';
    ctx.shadowBlur = isNext ? 18 : 0;
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Lanterns strung around the rim.
    for (let i = 0; i < 12; i += 1) {
      const p = points[i * 3];
      ctx.beginPath();
      ctx.arc(p.x, p.y, clamp(1.9 * centre.scale, 1.2, 6.5), 0, Math.PI * 2);
      ctx.fillStyle = done ? '#7be495' : isNext ? '#fff3d6' : '#bfe8e2';
      ctx.fill();
    }
    if (isNext && centre.z < 1600) {
      const size = clamp(15 * centre.scale, 10, 26);
      ctx.font = `800 ${size}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.cream;
      ctx.fillText(`${index + 1}`, centre.x, centre.y - WORLD.ringRadius * centre.scale - 12);
    }
  }
}

function drawCratesAndParticles(ctx, cam, state) {
  for (const crate of state.crates) {
    const p = project(cam, crate.x, crate.y, crate.z);
    if (!p) continue;
    const s = clamp(p.scale, 0.2, 3);
    if (!crate.landed) {
      // Parachute canopy.
      ctx.fillStyle = PALETTE.coral;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 9 * s, 8.5 * s, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(253,246,227,0.85)';
      ctx.lineWidth = Math.max(1, s);
      ctx.beginPath();
      ctx.moveTo(p.x - 8 * s, p.y - 9 * s); ctx.lineTo(p.x - 2.6 * s, p.y - 2 * s);
      ctx.moveTo(p.x + 8 * s, p.y - 9 * s); ctx.lineTo(p.x + 2.6 * s, p.y - 2 * s);
      ctx.stroke();
    }
    ctx.fillStyle = crate.scored ? '#7be495' : '#c98d4e';
    ctx.fillRect(p.x - 3.4 * s, p.y - 3.4 * s, 6.8 * s, 6.8 * s);
    ctx.strokeStyle = '#7a5326';
    ctx.lineWidth = Math.max(1, s);
    ctx.strokeRect(p.x - 3.4 * s, p.y - 3.4 * s, 6.8 * s, 6.8 * s);
    ctx.beginPath();
    ctx.moveTo(p.x - 3.4 * s, p.y - 3.4 * s);
    ctx.lineTo(p.x + 3.4 * s, p.y + 3.4 * s);
    ctx.stroke();
  }
  for (const particle of state.particles) {
    const p = project(cam, particle.x, particle.y, particle.z);
    if (!p) continue;
    ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.beginPath();
    ctx.arc(p.x, p.y, clamp(1.8 * p.scale, 1, 6), 0, Math.PI * 2);
    ctx.fillStyle = particle.colour;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
