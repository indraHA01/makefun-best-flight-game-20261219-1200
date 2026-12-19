// Instruments lit like a real panel: compass ribbon across the top, speed and
// altitude tapes, an artificial horizon, fuel/hull/throttle gauges, a delta
// minimap, and the objective arrow that keeps the next lantern in reach.

import { FIELD, FONT, FONT_MONO, PALETTE } from './config.js';
import { headingDegrees } from './flight.js';
import { angleDelta, clamp } from './random.js';
import { currentObjective } from './sortie.js';
import { RAFTS, RINGS, STRIPS } from './world.js';

function panel(ctx, x, y, w, h, radius = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function text(ctx, value, x, y, size, colour = PALETTE.hudText, align = 'left', weight = 700, font = FONT) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(value, x, y);
}

export function drawHud(ctx, state, screen, best, time) {
  const plane = state.plane;
  drawCompass(ctx, plane);
  drawTape(ctx, 26, 240, 'SPEED', Math.round(plane.speed * 1.944), 'kt', plane.speed * 1.944, 15, plane.stalled);
  drawTape(ctx, FIELD.width - 118, 240, 'ALTITUDE', Math.round(plane.y * 3.281), 'ft', plane.y * 3.281, 200, false);
  drawObjective(ctx, state);
  drawMinimap(ctx, state);
  drawPanelCluster(ctx, state);
  drawFlightMarker(ctx, plane, time);
  if (state.messageT > 0 && screen === 'flying') {
    const w = Math.min(760, ctx.measureText(state.message).width + 220);
    panel(ctx, FIELD.width / 2 - w / 2, FIELD.height - 58, w, 40, 20);
    text(ctx, state.message, FIELD.width / 2, FIELD.height - 32, 19, PALETTE.hudText, 'center', 600);
  }
  if (state.bannerT > 0 && screen === 'flying') {
    text(ctx, state.banner.toUpperCase(), FIELD.width / 2, 118, 34, PALETTE.cream, 'center', 800);
  }
  if (plane.stalled && screen === 'flying' && Math.sin(time * 9) > -0.2) {
    panel(ctx, FIELD.width / 2 - 120, 168, 240, 46, 10);
    text(ctx, '⚠ STALL', FIELD.width / 2, 200, 30, PALETTE.danger, 'center', 800);
  }
  if (screen === 'title') drawTitle(ctx, state, best);
  if (screen === 'paused') drawPaused(ctx);
  if (screen === 'ended') drawEnd(ctx, state, best);
}

function drawCompass(ctx, plane) {
  const cx = FIELD.width / 2;
  panel(ctx, cx - 250, 14, 500, 52, 14);
  const heading = headingDegrees(plane);
  const pxPerDeg = 4.2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx - 250, 14, 500, 52, 14);
  ctx.clip();
  for (let offset = -70; offset <= 70; offset += 5) {
    const deg = ((Math.round(heading / 5) * 5 + offset) % 360 + 360) % 360;
    const x = cx + (deg - heading + (deg - heading > 180 ? -360 : deg - heading < -180 ? 360 : 0)) * pxPerDeg;
    if (x < cx - 248 || x > cx + 248) continue;
    const major = deg % 45 === 0;
    ctx.strokeStyle = PALETTE.hudDim;
    ctx.lineWidth = major ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x, 52);
    ctx.lineTo(x, major ? 38 : 45);
    ctx.stroke();
    if (major) {
      const label = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[deg];
      text(ctx, label, x, 34, deg % 90 === 0 ? 21 : 16, deg === 0 ? PALETTE.gold : PALETTE.hudText, 'center', 800);
    }
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(cx - 9, 14);
  ctx.lineTo(cx + 9, 14);
  ctx.lineTo(cx, 27);
  ctx.closePath();
  ctx.fill();
  text(ctx, `${String(Math.round(heading)).padStart(3, '0')}°`, cx, 88, 20, PALETTE.cream, 'center', 800, FONT_MONO);
}

function drawTape(ctx, x, y, label, value, unit, raw, step, alarm) {
  panel(ctx, x, y, 92, 278, 14);
  text(ctx, label, x + 46, y + 28, 14, PALETTE.hudDim, 'center', 800);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y + 36, 92, 172, 8);
  ctx.clip();
  const centre = y + 122;
  const pxPerUnit = label === 'SPEED' ? 2.6 : 0.34;
  const base = Math.floor(raw / step) * step;
  for (let v = base - step * 4; v <= base + step * 4; v += step) {
    if (v < 0) continue;
    const yy = centre - (v - raw) * pxPerUnit;
    if (yy < y + 40 || yy > y + 204) continue;
    ctx.strokeStyle = PALETTE.hudDim;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 8, yy);
    ctx.lineTo(x + 24, yy);
    ctx.stroke();
    text(ctx, String(v), x + 30, yy + 6, 16, PALETTE.hudDim, 'left', 700, FONT_MONO);
  }
  ctx.restore();
  ctx.fillStyle = alarm ? PALETTE.danger : PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(x + 92, centre - 11);
  ctx.lineTo(x + 78, centre);
  ctx.lineTo(x + 92, centre + 11);
  ctx.closePath();
  ctx.fill();
  panel(ctx, x + 8, y + 218, 76, 48, 9);
  text(ctx, String(value), x + 46, y + 246, 27, alarm ? PALETTE.danger : PALETTE.cream, 'center', 800, FONT_MONO);
  text(ctx, unit, x + 46, y + 262, 13, PALETTE.hudDim, 'center', 700);
}

function drawObjective(ctx, state) {
  const objective = currentObjective(state);
  panel(ctx, 26, 14, 330, 92, 14);
  text(ctx, state.def.name.toUpperCase(), 44, 44, 17, PALETTE.gold, 'left', 800);
  if (objective) {
    const plane = state.plane;
    const dist = Math.round(Math.hypot(objective.x - plane.x, objective.z - plane.z));
    text(ctx, objective.label, 44, 72, 20, PALETTE.hudText, 'left', 700);
    text(ctx, `${dist} m`, 44, 96, 17, PALETTE.hudDim, 'left', 700, FONT_MONO);
    // Bearing arrow relative to the nose.
    const bearing = Math.atan2(objective.x - plane.x, -(objective.z - plane.z));
    const rel = angleDelta(plane.heading, bearing);
    ctx.save();
    ctx.translate(322, 60);
    ctx.rotate(rel);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(11, 13);
    ctx.lineTo(0, 6);
    ctx.lineTo(-11, 13);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const mins = Math.floor(state.time / 60);
  const secs = Math.floor(state.time % 60);
  text(ctx, `SCORE ${Math.round(state.score)}   ${mins}:${String(secs).padStart(2, '0')}`,
    FIELD.width - 26, 44, 19, PALETTE.cream, 'right', 800, FONT_MONO);
}

function drawMinimap(ctx, state) {
  const size = 168;
  const x = FIELD.width - size - 26;
  const y = 58;
  panel(ctx, x, y, size, size, 14);
  const toMap = (wx, wz) => [x + size / 2 + (wx / 4400) * size, y + size / 2 + (wz / 4400) * size];
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 14);
  ctx.clip();
  ctx.fillStyle = 'rgba(43,138,150,0.5)';
  ctx.fillRect(x, y, size, size);
  // Island blobs.
  ctx.fillStyle = 'rgba(121,189,109,0.9)';
  for (const [ix, iz, r] of [[0, 620, 620], [-780, -980, 560], [1080, -380, 600], [-1250, 250, 520], [420, -1180, 500], [-420, -250, 430], [1420, 720, 560], [620, 1150, 540]]) {
    const [mx, my] = toMap(ix, iz);
    ctx.beginPath();
    ctx.arc(mx, my, (r / 4400) * size, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const strip of STRIPS) {
    const [mx, my] = toMap(strip.x, strip.z);
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(mx - 5, my - 1.6, 10, 3.2);
  }
  if (state.def.id === 'rings') {
    RINGS.forEach((ring, i) => {
      const [mx, my] = toMap(ring.x, ring.z);
      ctx.beginPath();
      ctx.arc(mx, my, i === state.ringIndex ? 5 : 3.4, 0, Math.PI * 2);
      ctx.fillStyle = i < state.ringIndex ? PALETTE.ok : i === state.ringIndex ? PALETTE.gold : 'rgba(191,232,226,0.8)';
      ctx.fill();
    });
  }
  if (state.def.id === 'rescue') {
    RAFTS.forEach((raft, i) => {
      const [mx, my] = toMap(raft.x, raft.z);
      ctx.beginPath();
      ctx.arc(mx, my, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = state.raftsDone[i] ? PALETTE.ok : PALETTE.coral;
      ctx.fill();
    });
  }
  const plane = state.plane;
  const [px, py] = toMap(plane.x, plane.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(plane.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 7);
  ctx.lineTo(0, 3.4);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
  text(ctx, 'N', x + size / 2, y + 17, 14, PALETTE.cream, 'center', 800);
}

function drawPanelCluster(ctx, state) {
  const plane = state.plane;
  // Artificial horizon, bottom left.
  const hx = 96;
  const hy = 612;
  panel(ctx, 26, 534, 140, 156, 14);
  ctx.save();
  ctx.beginPath();
  ctx.arc(hx, hy, 56, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(hx, hy);
  ctx.rotate(-plane.bank);
  const pitchPx = plane.pitch * 90;
  ctx.fillStyle = '#6db3c9';
  ctx.fillRect(-80, -80 + pitchPx, 160, 80);
  ctx.fillStyle = '#8a6a48';
  ctx.fillRect(-80, pitchPx, 160, 80);
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-80, pitchPx); ctx.lineTo(80, pitchPx); ctx.stroke();
  ctx.lineWidth = 1.4;
  for (const off of [-30, -15, 15, 30]) {
    ctx.beginPath();
    ctx.moveTo(-18, pitchPx + off);
    ctx.lineTo(18, pitchPx + off);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx, hy, 56, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(hx - 34, hy); ctx.lineTo(hx - 12, hy); ctx.lineTo(hx, hy + 7);
  ctx.lineTo(hx + 12, hy); ctx.lineTo(hx + 34, hy);
  ctx.stroke();
  text(ctx, 'ATTITUDE', hx, 556, 13, PALETTE.hudDim, 'center', 800);

  // Gauges, bottom right: fuel, hull, throttle, plus flap/gear lamps.
  const gx = FIELD.width - 252;
  panel(ctx, gx, 534, 226, 156, 14);
  const gauge = (label, value, yy, colour) => {
    text(ctx, label, gx + 18, yy + 15, 14, PALETTE.hudDim, 'left', 800);
    ctx.fillStyle = 'rgba(253,246,227,0.16)';
    ctx.beginPath(); ctx.roundRect(gx + 82, yy, 118, 17, 8); ctx.fill();
    ctx.fillStyle = value < 24 ? PALETTE.danger : colour;
    ctx.beginPath(); ctx.roundRect(gx + 82, yy, 118 * clamp(value / 100, 0, 1), 17, 8); ctx.fill();
    text(ctx, `${Math.round(value)}`, gx + 208, yy + 15, 15, PALETTE.cream, 'right', 800, FONT_MONO);
  };
  gauge('FUEL', plane.fuel, 552, PALETTE.gold);
  gauge('HULL', plane.hull, 582, PALETTE.ok);
  gauge('THR', plane.throttle * 100, 612, '#7fd8e8');
  const lamp = (label, on, lx) => {
    ctx.beginPath(); ctx.arc(lx, 656, 7, 0, Math.PI * 2);
    ctx.fillStyle = on ? PALETTE.ok : 'rgba(253,246,227,0.22)';
    ctx.fill();
    text(ctx, label, lx + 12, 662, 14, PALETTE.hudText, 'left', 700);
  };
  lamp('FLAPS', plane.flaps, gx + 24);
  lamp('GEAR', plane.gearDown, gx + 96);
  const vsi = plane.vy * 196.85;
  text(ctx, `VSI ${vsi >= 0 ? '+' : ''}${Math.round(vsi)}`, gx + 208, 662, 13, PALETTE.hudDim, 'right', 700, FONT_MONO);
}

function drawFlightMarker(ctx, plane, time) {
  const cx = FIELD.width / 2;
  const cy = 330;
  ctx.strokeStyle = 'rgba(253,246,227,0.75)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 16, cy);
  ctx.moveTo(cx + 16, cy); ctx.lineTo(cx + 34, cy);
  ctx.moveTo(cx, cy - 24); ctx.lineTo(cx, cy - 16);
  ctx.stroke();
  if (plane.grounded) text(ctx, plane.onWater ? 'ON THE WATER' : 'ON THE STRIP', cx, cy + 44, 16, PALETTE.gold, 'center', 800);
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(10, 28, 38, 0.34)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 70, 120, 560, 470, 22);
  text(ctx, 'TIDEGLASS COURIER', 108, 192, 47, PALETTE.cream, 'left', 800);
  text(ctx, 'Dawn post over the Mirror Delta', 110, 228, 22, PALETTE.gold, 'left', 600);
  const lines = [
    'You fly the only seaplane in a flooded delta at sunrise.',
    'Lantern rings, rescue rafts and storm mail — pick a sortie:',
    '',
    '1  Lantern Ring Slalom — thread 8 rings in order',
    '2  Raft Rescue — drop crates (B) on the smoke columns',
    '3  Storm Mail — land North, East, Home in the gusts',
    '',
    'W/S pitch · A/D bank · Shift/Ctrl throttle · Space brake',
    'F flaps · G gear · B drop crate · mouse hold steers',
    'P pause · M mute · R restart',
  ];
  lines.forEach((line, i) => text(ctx, line, 110, 272 + i * 30, 19, PALETTE.hudText, 'left', i >= 3 && i <= 5 ? 700 : 500));
  text(ctx, 'Press ENTER or click to fly', 110, 566, 23, PALETTE.ok, 'left', 800);
  if (best > 0) text(ctx, `Best score ${best}`, 592, 566, 18, PALETTE.hudDim, 'right', 700, FONT_MONO);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 28, 38, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, FIELD.width / 2 - 210, 270, 420, 170, 20);
  text(ctx, 'PAUSED', FIELD.width / 2, 338, 42, PALETTE.cream, 'center', 800);
  text(ctx, 'P to resume · R to restart · 1/2/3 sorties', FIELD.width / 2, 384, 18, PALETTE.hudDim, 'center', 600);
}

function drawEnd(ctx, state, best) {
  ctx.fillStyle = 'rgba(10, 28, 38, 0.42)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, FIELD.width / 2 - 330, 196, 660, 320, 22);
  const won = state.status === 'won';
  text(ctx, won ? 'SORTIE COMPLETE ✈' : 'SORTIE OVER', FIELD.width / 2, 272, 44, won ? PALETTE.ok : PALETTE.danger, 'center', 800);
  text(ctx, state.endReason, FIELD.width / 2, 318, 20, PALETTE.hudText, 'center', 600);
  const mins = Math.floor(state.time / 60);
  const secs = Math.floor(state.time % 60);
  text(ctx, `Score ${Math.round(state.score)} · Time ${mins}:${String(secs).padStart(2, '0')} · Hull ${Math.round(state.plane.hull)}% · Fuel ${Math.round(state.plane.fuel)}%`,
    FIELD.width / 2, 366, 21, PALETTE.cream, 'center', 700, FONT_MONO);
  if (best > 0) text(ctx, `Best score ${best}`, FIELD.width / 2, 402, 18, PALETTE.hudDim, 'center', 700, FONT_MONO);
  text(ctx, 'ENTER fly again · 1/2/3 pick a sortie', FIELD.width / 2, 462, 21, PALETTE.gold, 'center', 800);
}
