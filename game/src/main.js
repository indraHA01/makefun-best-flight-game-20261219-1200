// Tideglass Courier — main loop. A dawn seaplane post run over the Mirror
// Delta: three sorties (lantern rings, raft rescue, storm mail), one honest
// flight model, and every pixel and sound made in code. No library, no
// network, no borrowed art: open index.html and fly.
//
//   W/S or ↑/↓ pitch · A/D or ←/→ bank · Shift/Ctrl throttle · Space brake
//   F flaps · G gear · B drop crate · hold mouse to steer
//   1/2/3 sorties · P pause · M mute · R restart

import { BEST_KEY, FIELD, STEP } from './config.js';
import { makeAudio } from './audio.js';
import { makeCamera } from './camera.js';
import { drawHud } from './hud.js';
import { makeInput } from './input.js';
import { drawDelta } from './render-delta.js';
import { drawPlane } from './render-plane.js';
import { drawSky } from './render-sky.js';
import { stageShot } from './shots.js';
import { dropCrate, makeSortie, stepSortie } from './sortie.js';
import { buildProps } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const input = makeInput(canvas);
const audio = makeAudio();
const props = buildProps(7);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

let sortieIndex = 0;
let state = shotName ? stageShot(shotName) : makeSortie(0);
let screen = shotName ? 'flying' : 'title'; // title | flying | paused | ended
let best = Number(window.localStorage.getItem(BEST_KEY) || 0);
let elapsed = shotName ? 24.5 : 0; // a fixed dawn moment for screenshots
let accumulator = 0;
let lastStamp = performance.now();

function announce(text) {
  statusLine.textContent = text;
}

function startSortie(index) {
  sortieIndex = index;
  state = makeSortie(index);
  screen = 'flying';
  audio.unlock();
  announce(`${state.def.name}. ${state.def.brief}`);
}

function recordBest() {
  const score = Math.round(state.score);
  if (score > best) {
    best = score;
    try { window.localStorage.setItem(BEST_KEY, String(best)); } catch { /* private mode */ }
  }
}

/** One-shot presses: sorties, pause, flaps, gear, crate drop, mute. */
function handlePresses() {
  for (const press of input.drainPresses()) {
    if (press.startsWith('sortie-')) startSortie(Number(press.slice(-1)));
    else if (press === 'start') {
      audio.unlock();
      if (screen === 'title' || screen === 'ended') startSortie(sortieIndex);
    } else if (press === 'restart') startSortie(sortieIndex);
    else if (press === 'pause' && (screen === 'flying' || screen === 'paused')) {
      screen = screen === 'flying' ? 'paused' : 'flying';
    } else if (press === 'mute') {
      announce(audio.toggleMute() ? 'Sound off.' : 'Sound on.');
    } else if (screen === 'flying' && press === 'flaps') {
      state.plane.flaps = !state.plane.flaps;
      announce(state.plane.flaps ? 'Flaps down.' : 'Flaps up.');
    } else if (screen === 'flying' && press === 'gear') {
      state.plane.gearDown = !state.plane.gearDown;
      announce(state.plane.gearDown ? 'Gear down.' : 'Gear up.');
    } else if (screen === 'flying' && press === 'drop') {
      dropCrate(state);
    }
  }
}

/** Fixed-step simulation, decoupled from the display rate. */
function simulate(dt) {
  if (screen === 'title') {
    // The title flies itself: a gentle dawn circuit behind the panel.
    elapsed += dt;
    const plane = state.plane;
    plane.heading += dt * 0.055;
    plane.bank += (-0.24 - plane.bank) * dt;
    plane.x += Math.sin(plane.heading) * plane.speed * dt;
    plane.z += -Math.cos(plane.heading) * plane.speed * dt;
    plane.y += (118 - plane.y) * dt * 0.4;
    plane.propAngle += dt * 34;
    return;
  }
  if (screen !== 'flying') return;
  elapsed += dt;
  accumulator += Math.min(dt, 0.12);
  const stick = input.read();
  while (accumulator >= STEP) {
    stepSortie(state, stick, STEP);
    accumulator -= STEP;
  }
  for (const event of state.events.splice(0)) audio.play(event);
  if (state.status !== 'flying') {
    screen = 'ended';
    recordBest();
    announce(state.endReason);
  }
  audio.update(state.plane, screen === 'flying');
}

/** Draw one frame: sky, delta, aeroplane, instruments. */
function render() {
  const stick = screen === 'flying' ? input.read() : { pitch: 0, roll: 0 };
  const cam = makeCamera(state.plane, elapsed);
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  drawSky(ctx, cam, props, elapsed);
  drawDelta(ctx, cam, state, props, elapsed);
  drawPlane(ctx, state.plane, stick, elapsed);
  drawHud(ctx, state, screen, best, elapsed);
}

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * Math.max(scale, 0.4));
  canvas.height = Math.round(FIELD.height * Math.max(scale, 0.4));
}

function frame(stamp) {
  const dt = Math.min(0.1, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  handlePresses();
  if (!shotName) simulate(dt);
  render();
  window.requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
resize();
announce('Tideglass Courier. Press Enter to fly the lantern ring slalom.');
window.requestAnimationFrame(frame);
