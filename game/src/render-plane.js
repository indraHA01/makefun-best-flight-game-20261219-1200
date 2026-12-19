// The Tideglass herself, drawn big in chase view: glass canopy with the pilot
// inside, coral-and-cream wings that flex with the bank, a blurred propeller,
// twin pontoons, blinking nav lights and wingtip vapour in hard turns.

import { FIELD, PALETTE } from './config.js';
import { clamp } from './random.js';

export function drawPlane(ctx, plane, input, time) {
  const cx = FIELD.width / 2 + Math.sin(time * 41) * plane.shake * 3;
  const cy = 512 - plane.pitch * 46 + Math.cos(time * 37) * plane.shake * 3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.82);
  const flex = Math.abs(plane.bank) * 9;

  drawWakeAndSpray(ctx, plane, time);
  drawWing(ctx, -1, flex, input);
  drawWing(ctx, 1, flex, input);
  drawTail(ctx, input);
  drawFuselage(ctx, plane, time);
  drawPontoons(ctx, plane);
  ctx.restore();
}

function drawWakeAndSpray(ctx, plane, time) {
  if (plane.onWater && plane.grounded && plane.speed > 4) {
    ctx.fillStyle = 'rgba(253,246,227,0.55)';
    for (let i = 0; i < 16; i += 1) {
      const spread = ((i * 37) % 90) - 45;
      const back = 46 + ((i * 53 + Math.floor(time * 90)) % 90);
      ctx.beginPath();
      ctx.ellipse(spread * 1.7, 62 + back * 0.5, 9 + back * 0.12, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (Math.abs(plane.bank) > 0.55 && !plane.grounded) {
    // Wingtip vapour ribbons in a hard turn.
    ctx.strokeStyle = 'rgba(253,246,227,0.5)';
    ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 252, -30);
      ctx.quadraticCurveTo(side * 285, 44, side * 268, 104);
      ctx.stroke();
    }
  }
}

function drawWing(ctx, side, flex, input) {
  const tipX = side * 258;
  const tipY = -38 - flex;
  const rootX = side * 34;
  const grad = ctx.createLinearGradient(rootX, 0, tipX, 0);
  grad.addColorStop(0, '#f7ead0');
  grad.addColorStop(0.72, '#f3ddba');
  grad.addColorStop(0.73, PALETTE.coral);
  grad.addColorStop(1, '#d95f3d');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(rootX, -22);
  ctx.quadraticCurveTo(side * 150, -38 - flex * 0.6, tipX, tipY - 8);
  ctx.quadraticCurveTo(tipX + side * 7, tipY + 4, tipX - side * 4, tipY + 13);
  ctx.quadraticCurveTo(side * 140, -6 - flex * 0.4, rootX, 20);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(122, 70, 40, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Rib stitching lines along the wing.
  ctx.strokeStyle = 'rgba(160, 110, 70, 0.35)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i <= 5; i += 1) {
    const x = side * (52 + i * 36);
    const lift = flex * (i / 6);
    ctx.beginPath();
    ctx.moveTo(x, -30 - lift);
    ctx.lineTo(x, 2 - lift * 0.7);
    ctx.stroke();
  }
  // Aileron, deflecting with the stick.
  const deflect = input.roll * side * 7;
  ctx.fillStyle = '#e8cfa4';
  ctx.beginPath();
  ctx.moveTo(side * 168, -8 - flex * 0.55);
  ctx.lineTo(side * 246, tipY + 12);
  ctx.lineTo(side * 246, tipY + 20 + deflect);
  ctx.lineTo(side * 168, 1 + deflect * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,70,40,0.5)';
  ctx.stroke();
  // Roundel: a rising-sun disc, the delta post mark.
  const rx = side * 196;
  const ry = -24 - flex * 0.8;
  ctx.beginPath(); ctx.arc(rx, ry, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#2b8a96'; ctx.fill();
  ctx.beginPath(); ctx.arc(rx, ry + 3, 10.5, Math.PI, 0);
  ctx.fillStyle = PALETTE.gold; ctx.fill();
  ctx.fillStyle = '#2b8a96';
  ctx.fillRect(rx - 13, ry + 5, 26, 3);
  ctx.fillRect(rx - 10, ry + 10, 20, 2.6);
}

function drawTail(ctx, input) {
  // Horizontal stabiliser with deflecting elevator.
  const deflect = input.pitch * 6;
  ctx.fillStyle = '#f3ddba';
  ctx.beginPath();
  ctx.moveTo(-112, 54);
  ctx.quadraticCurveTo(0, 42, 112, 54);
  ctx.lineTo(102, 70 + deflect);
  ctx.quadraticCurveTo(0, 62 + deflect, -102, 70 + deflect);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,70,40,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.coral;
  ctx.fillRect(-112, 52, 22, 13);
  ctx.fillRect(90, 52, 22, 13);
  // Vertical fin and rudder.
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(-7, 66);
  ctx.quadraticCurveTo(-4, 6, 4, -4);
  ctx.quadraticCurveTo(15, 22, 13, 66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TG', 4, 44);
}

function drawFuselage(ctx, plane, time) {
  // Body: a tapered teal hull from tail to cowling.
  const body = ctx.createLinearGradient(-40, 0, 40, 0);
  body.addColorStop(0, '#1d6a78');
  body.addColorStop(0.5, '#35a0a8');
  body.addColorStop(1, '#1d6a78');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-15, 68);
  ctx.quadraticCurveTo(-38, 26, -36, -34);
  ctx.quadraticCurveTo(-30, -86, 0, -92);
  ctx.quadraticCurveTo(30, -86, 36, -34);
  ctx.quadraticCurveTo(38, 26, 15, 68);
  ctx.quadraticCurveTo(0, 76, -15, 68);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(13,50,60,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Cream cheatline.
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-35, 8);
  ctx.quadraticCurveTo(0, 20, 35, 8);
  ctx.stroke();

  // Glass canopy with the pilot's helmet inside, sun glinting off it.
  const glass = ctx.createLinearGradient(-24, -78, 24, -8);
  glass.addColorStop(0, 'rgba(190, 235, 240, 0.96)');
  glass.addColorStop(0.45, 'rgba(110, 190, 205, 0.9)');
  glass.addColorStop(1, 'rgba(52, 120, 140, 0.94)');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-25, -6);
  ctx.quadraticCurveTo(-27, -62, 0, -76);
  ctx.quadraticCurveTo(27, -62, 25, -6);
  ctx.quadraticCurveTo(0, 4, -25, -6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(253,246,227,0.85)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Pilot: coral helmet, cream scarf streaming.
  ctx.beginPath(); ctx.arc(0, -40, 12.5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.coral; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -37, 8.6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.fillStyle = '#8a5a3b'; ctx.fill();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(6, -28);
  ctx.quadraticCurveTo(20 + Math.sin(time * 9) * 4, -12, 15, 6 + Math.sin(time * 7) * 3);
  ctx.stroke();
  // Canopy frame + glint.
  ctx.strokeStyle = 'rgba(23,48,60,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(0, -4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-16, -66); ctx.quadraticCurveTo(-20, -38, -14, -16); ctx.stroke();

  // Cowling and spinning propeller disc ahead of the nose.
  ctx.fillStyle = '#17525e';
  ctx.beginPath();
  ctx.ellipse(0, -92, 27, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -100, 62, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(40, 34, 30, ${0.16 + plane.throttle * 0.2})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(60, 48, 40, ${0.35 + plane.throttle * 0.4})`;
  ctx.lineWidth = 5;
  for (let i = 0; i < 2; i += 1) {
    const a = plane.propAngle + i * Math.PI;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * -58, -100 + Math.sin(a) * -11);
    ctx.lineTo(Math.cos(a) * 58, -100 + Math.sin(a) * 11);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, -100, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.gold; ctx.fill();

  // Exhaust puffs at high throttle.
  if (plane.throttle > 0.72 && !plane.grounded) {
    ctx.fillStyle = 'rgba(253,246,227,0.35)';
    for (let i = 0; i < 4; i += 1) {
      const back = ((time * 130 + i * 34) % 120);
      ctx.beginPath();
      ctx.arc(30 + back * 0.12, -58 + back, 4 + back * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Nav lights: red port, green starboard, white tail strobe.
  const blink = Math.sin(time * 5.2) > 0.55;
  ctx.beginPath(); ctx.arc(-258, -38, 5, 0, Math.PI * 2);
  ctx.fillStyle = blink ? '#ff4b3e' : 'rgba(255,75,62,0.45)'; ctx.fill();
  ctx.beginPath(); ctx.arc(258, -38, 5, 0, Math.PI * 2);
  ctx.fillStyle = blink ? '#39e07a' : 'rgba(57,224,122,0.45)'; ctx.fill();
  if (blink) {
    ctx.beginPath(); ctx.arc(0, 74, 4.4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.fill();
  }
}

function drawPontoons(ctx, plane) {
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#17525e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side * 22, 26);
    ctx.lineTo(side * 52, 66);
    ctx.moveTo(side * 30, -6);
    ctx.lineTo(side * 54, 60);
    ctx.stroke();
    const grad = ctx.createLinearGradient(side * 38, 0, side * 70, 0);
    grad.addColorStop(0, '#f7ead0');
    grad.addColorStop(1, '#d9bd8f');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * 40, 78);
    ctx.quadraticCurveTo(side * 40, 58, side * 54, 54);
    ctx.quadraticCurveTo(side * 70, 58, side * 69, 76);
    ctx.quadraticCurveTo(side * 68, 88, side * 54, 88);
    ctx.quadraticCurveTo(side * 41, 88, side * 40, 78);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(122,70,40,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.coral;
    ctx.fillRect(side > 0 ? 41 : -68, 64, 27, 6);
  }
  if (plane.gearDown) {
    ctx.fillStyle = PALETTE.ink;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.arc(side * 54, 94, 8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(side * 54, 94, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#cbb79b'; ctx.fill();
      ctx.fillStyle = PALETTE.ink;
    }
  }
}
