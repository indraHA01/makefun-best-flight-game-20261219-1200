// The three sorties of the Mirror Delta post run. Each is a different kind of
// flying: thread the lantern rings, drop rescue crates on rafts, or carry the
// storm mail between strips on a tight tank in gusting wind.

import { makePlane, stepFlight } from './flight.js';
import { RAFTS, RINGS, STRIPS, heightAt } from './world.js';

export const SORTIES = [
  {
    id: 'rings', name: '1 · Lantern Ring Slalom',
    brief: 'Thread all 8 lantern rings in order. Smooth banks beat fast ones.',
    fuel: 100, wind: 0.6,
    start: { x: 0, y: 120, z: 760, heading: 0, speed: 44, throttle: 0.62 },
  },
  {
    id: 'rescue', name: '2 · Raft Rescue',
    brief: 'Drop a supply crate (B) onto each raft smoke column. Lead the fall!',
    fuel: 100, wind: 1.6,
    start: { x: -900, y: 135, z: 420, heading: 1.05, speed: 46, throttle: 0.62 },
  },
  {
    id: 'mail', name: '3 · Storm Mail',
    brief: 'Land at North, then East, then Home Strip. Gusts up, fuel tight.',
    fuel: 62, wind: 4.6,
    start: { x: 0, y: 130, z: 820, heading: 0, speed: 46, throttle: 0.66 },
  },
];

export function makeSortie(index) {
  const def = SORTIES[index];
  const plane = makePlane(def.start);
  plane.fuel = def.fuel;
  return {
    def, index, plane,
    status: 'flying', // flying | won | lost
    time: 0, score: 0,
    ringIndex: 0,
    raftsDone: RAFTS.map(() => false),
    cratesLeft: 6, crates: [],
    mailLeg: 0, // index into MAIL_ROUTE
    message: def.brief, messageT: 6,
    banner: def.name, bannerT: 3.2,
    events: [], particles: [],
    wind: { x: 0, z: 0 },
    endReason: '',
  };
}

export const MAIL_ROUTE = ['north', 'east', 'home'];

/** The current objective as {x, y, z, label} for the HUD arrow and minimap. */
export function currentObjective(state) {
  if (state.def.id === 'rings') {
    const ring = RINGS[state.ringIndex];
    return ring ? { ...ring, label: `Ring ${state.ringIndex + 1} of ${RINGS.length}` } : null;
  }
  if (state.def.id === 'rescue') {
    const i = state.raftsDone.findIndex((done) => !done);
    return i === -1 ? null : { x: RAFTS[i].x, y: 6, z: RAFTS[i].z, label: `${RAFTS[i].name} · crates ${state.cratesLeft}` };
  }
  const strip = STRIPS.find((s) => s.id === MAIL_ROUTE[state.mailLeg]);
  return strip ? { x: strip.x, y: strip.elev, z: strip.z, label: `Land: ${strip.name}` } : null;
}

function say(state, text, seconds = 3.4) {
  state.message = text;
  state.messageT = seconds;
}

function burst(state, x, y, z, colour, count = 22, speed = 9) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    state.particles.push({
      x, y, z, colour, life: 0.9 + (i % 5) * 0.12, maxLife: 1.4,
      vx: Math.cos(a) * speed, vy: 3 + (i % 4), vz: Math.sin(a) * speed,
    });
  }
}

/** Drop a supply crate from the belly hatch; it keeps the plane's velocity. */
export function dropCrate(state) {
  const plane = state.plane;
  if (state.cratesLeft <= 0 || plane.grounded || state.status !== 'flying') return;
  state.cratesLeft -= 1;
  const fx = Math.sin(plane.heading);
  const fz = -Math.cos(plane.heading);
  state.crates.push({
    x: plane.x, y: plane.y - 2, z: plane.z,
    vx: fx * plane.speed * 0.92, vy: plane.vy - 1, vz: fz * plane.speed * 0.92,
    landed: false, scored: false, spin: 0,
  });
  state.events.push('drop');
  say(state, `Crate away — ${state.cratesLeft} left in the hold.`, 2.2);
}

/** Advance the whole sortie: wind, flight, objectives, crates, particles. */
export function stepSortie(state, input, dt) {
  if (state.status !== 'flying') return;
  state.time += dt;
  state.messageT = Math.max(0, state.messageT - dt);
  state.bannerT = Math.max(0, state.bannerT - dt);

  // Gusting dawn wind, strongest on the storm-mail run.
  const gust = 0.65 + 0.35 * Math.sin(state.time * 0.9) + 0.22 * Math.sin(state.time * 2.7);
  state.wind.x = Math.sin(2.2) * state.def.wind * gust;
  state.wind.z = -Math.cos(2.2) * state.def.wind * gust;

  const before = state.events.length;
  stepFlight(state.plane, input, state.wind, dt, state.events);
  for (let i = before; i < state.events.length; i += 1) reactToFlightEvent(state, state.events[i]);

  stepCrates(state, dt);
  checkObjectives(state);

  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    p.vy -= 6 * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  const plane = state.plane;
  if (plane.hull <= 0) finish(state, false, 'The Tideglass is wrecked in the delta mud.');
  else if (plane.fuel <= 0 && plane.grounded && plane.speed < 2) {
    finish(state, false, 'Out of fuel, bobbing on the mirror. The post waits for tomorrow.');
  }
}

function reactToFlightEvent(state, event) {
  const plane = state.plane;
  if (event === 'touchdown') { say(state, 'A gentle touchdown. The ground crew waves.'); state.score += 120; }
  if (event === 'splashdown') { say(state, 'Pontoons kiss the mirror — a clean water landing.'); state.score += 100; }
  if (event === 'hard') say(state, 'Hard arrival! The hull creaks in protest.');
  if (event === 'rough') say(state, 'That was terraces, not a runway. Hull damaged!');
  if (event === 'liftoff') say(state, 'Airborne again.', 1.8);
  if (event === 'stall') say(state, 'STALL — nose down, add power!', 1.4);
  if (plane.grounded && plane.speed < 3 && plane.fuel < 96) {
    plane.fuel = Math.min(100, plane.fuel + 0.55); // ground crew / fuel drum
  }
}

function stepCrates(state, dt) {
  for (const crate of state.crates) {
    if (crate.landed) continue;
    crate.vy -= 13.5 * dt; // a little parachute drag built into the number
    crate.vx *= 1 - 0.55 * dt;
    crate.vz *= 1 - 0.55 * dt;
    crate.x += crate.vx * dt;
    crate.y += crate.vy * dt;
    crate.z += crate.vz * dt;
    crate.spin += dt * 2.4;
    const floor = Math.max(heightAt(crate.x, crate.z), 0) + 1;
    if (crate.y <= floor) {
      crate.y = floor;
      crate.landed = true;
      let best = -1;
      let bestDist = 1e9;
      RAFTS.forEach((raft, i) => {
        const d = Math.hypot(crate.x - raft.x, crate.z - raft.z);
        if (!state.raftsDone[i] && d < bestDist) { bestDist = d; best = i; }
      });
      if (best !== -1 && bestDist < 62) {
        state.raftsDone[best] = true;
        crate.scored = true;
        state.score += Math.max(150, 520 - Math.round(bestDist * 6));
        burst(state, crate.x, crate.y + 4, crate.z, '#ffc94d', 30, 11);
        state.events.push('chime');
        say(state, `${RAFTS[best].name} has its supplies! ${state.raftsDone.filter(Boolean).length} of ${RAFTS.length}.`);
      } else {
        burst(state, crate.x, crate.y + 2, crate.z, '#bfe8e2', 14, 6);
        state.events.push('splash');
        say(state, bestDist < 150 ? 'So close — lead the raft a touch more.' : 'The crate bobs away on the tide.');
      }
    }
  }
}

function checkObjectives(state) {
  const plane = state.plane;
  if (state.def.id === 'rings' && state.ringIndex < RINGS.length) {
    const ring = RINGS[state.ringIndex];
    const d = Math.hypot(plane.x - ring.x, plane.y - ring.y, plane.z - ring.z);
    if (d < 27) {
      state.ringIndex += 1;
      const centred = Math.max(0, 1 - d / 27);
      state.score += 300 + Math.round(centred * 300);
      burst(state, ring.x, ring.y, ring.z, '#ffd34d', 34, 13);
      state.events.push('chime');
      say(state, state.ringIndex >= RINGS.length
        ? 'Every lantern lit — the slalom is yours!'
        : `Ring ${state.ringIndex} threaded! Next lantern ahead.`);
      if (state.ringIndex >= RINGS.length) finish(state, true, 'All eight lantern rings threaded over the dawn delta.');
    }
  }
  if (state.def.id === 'rescue') {
    if (state.raftsDone.every(Boolean)) finish(state, true, 'Every raft fed and lantern-lit before breakfast.');
    else if (state.cratesLeft === 0 && state.crates.every((c) => c.landed)) {
      finish(state, false, 'The hold is empty and a raft still waits. Fly it again.');
    }
  }
  if (state.def.id === 'mail') {
    const target = STRIPS.find((s) => s.id === MAIL_ROUTE[state.mailLeg]);
    if (target && plane.grounded && plane.speed < 6) {
      const d = Math.hypot(plane.x - target.x, plane.z - target.z);
      if (d < 190) {
        state.mailLeg += 1;
        state.score += 650;
        plane.fuel = Math.min(100, plane.fuel + 34);
        burst(state, plane.x, plane.y + 6, plane.z, '#7be495', 26, 10);
        state.events.push('chime');
        if (state.mailLeg >= MAIL_ROUTE.length) finish(state, true, 'Storm mail delivered to all three strips. The delta owes you tea.');
        else say(state, `${target.name} served. Refuelled — next: ${STRIPS.find((s) => s.id === MAIL_ROUTE[state.mailLeg]).name}.`, 4.4);
      }
    }
  }
  // A slow drip of score for staying airborne and tidy.
  if (!plane.grounded) state.score += dtScore(state);
}

function dtScore(state) {
  return Math.abs(state.plane.bank) < 0.2 ? 0.06 : 0.02;
}

function finish(state, won, reason) {
  if (state.status !== 'flying') return;
  state.status = won ? 'won' : 'lost';
  state.endReason = reason;
  if (won) state.score += Math.max(0, 900 - Math.round(state.time * 2)) + Math.round(state.plane.hull * 4);
  state.events.push(won ? 'fanfare' : 'down');
}
