// Screenshot scenes behind ?shot=cover|bank|rescue|landing. Each stages a
// real moment of a real sortie — same physics state, same renderer — posed
// where the delta, the aircraft and the instruments all read at a glance.

import { makeSortie } from './sortie.js';

export function stageShot(name) {
  if (name === 'bank') {
    const state = makeSortie(0);
    Object.assign(state.plane, {
      x: -400, y: 92, z: -540, heading: -0.72, pitch: 0.04, bank: -0.58,
      speed: 54, throttle: 0.74, fuel: 81, hull: 96,
    });
    state.ringIndex = 2;
    state.score = 1740;
    state.time = 96;
    state.message = 'Ring 2 threaded! Next lantern ahead.';
    state.messageT = 3;
    state.bannerT = 0;
    return state;
  }
  if (name === 'rescue') {
    const state = makeSortie(1);
    Object.assign(state.plane, {
      x: 176, y: 60, z: 152, heading: 0.77, pitch: -0.03, bank: 0.16,
      speed: 47, throttle: 0.6, fuel: 74, hull: 100,
    });
    state.raftsDone[0] = true;
    state.cratesLeft = 4;
    state.crates.push({
      x: 428, y: 34, z: -138, vx: 18, vy: -11, vz: -16,
      landed: false, scored: false, spin: 1.2,
    });
    state.score = 980;
    state.time = 132;
    state.message = 'Crate away — lead the smoke column.';
    state.messageT = 3;
    state.bannerT = 0;
    return state;
  }
  if (name === 'landing') {
    const state = makeSortie(2);
    // Final approach to East Strip (heading -0.95), flaps and gear down.
    Object.assign(state.plane, {
      x: 1430, y: 54, z: -130, heading: -0.95, pitch: -0.06, bank: 0.05,
      speed: 35, throttle: 0.38, fuel: 41, hull: 88, flaps: true, gearDown: true,
    });
    state.mailLeg = 1;
    state.score = 1620;
    state.time = 214;
    state.message = 'East Strip ahead — gentle does it.';
    state.messageT = 3;
    state.bannerT = 0;
    return state;
  }
  // cover: first lantern ring dead ahead over Home Isle at sunrise.
  const state = makeSortie(0);
  Object.assign(state.plane, {
    x: -64, y: 104, z: 356, heading: 0.2, pitch: 0.03, bank: -0.17,
    speed: 52, throttle: 0.7, fuel: 92, hull: 100,
  });
  state.score = 1250;
  state.time = 84;
  state.message = 'Thread the golden lantern ring.';
  state.messageT = 3;
  state.bannerT = 0;
  return state;
}
