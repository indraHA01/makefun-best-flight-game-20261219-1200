// The Mirror Delta: a hand-placed archipelago of mangrove islands, flooded
// terraces and three landing strips, grown from analytic hills so the height
// under the plane is exact anywhere — no heightmap file, no loading.

import { WORLD } from './config.js';
import { hash2, makeRandom, smoothstep } from './random.js';

// Islands as gaussian hills: centre, radius, peak height above the water.
export const ISLANDS = [
  { x: 0, z: 620, r: 620, h: 46, name: 'Home Isle' },
  { x: -780, z: -980, r: 560, h: 58, name: 'North Isle' },
  { x: 1080, z: -380, r: 600, h: 52, name: 'East Isle' },
  { x: -1250, z: 250, r: 520, h: 74, name: 'Lantern Isle' },
  { x: 620, z: 1150, r: 540, h: 40, name: 'South Shoal' },
  { x: -420, z: -250, r: 430, h: 38, name: 'Terrace Isle' },
  { x: 420, z: -1180, r: 500, h: 66, name: 'Windmill Isle' },
  { x: 1420, z: 720, r: 560, h: 62, name: 'Coral Isle' },
  { x: -1520, z: -1250, r: 620, h: 84, name: 'Far Peak' },
  { x: 1580, z: -1320, r: 640, h: 78, name: 'Dawn Peak' },
  { x: -1650, z: 1180, r: 580, h: 56, name: 'Mist Isle' },
  { x: 150, z: -420, r: 340, h: 30, name: 'Middle Shoal' },
];

// Landing strips: centre, heading (radians, 0 = north), flattened elevation.
export const STRIPS = [
  { id: 'home', name: 'Home Strip', x: 0, z: 620, heading: 0, elev: 7 },
  { id: 'north', name: 'North Strip', x: -780, z: -980, heading: 0.55, elev: 9 },
  { id: 'east', name: 'East Strip', x: 1080, z: -380, heading: -0.95, elev: 8 },
];

// The ring slalom: eight lantern rings strung over the delta in order.
export const RINGS = [
  { x: 0, y: 95, z: 60, heading: 0 },
  { x: -260, y: 120, z: -420, heading: -0.5 },
  { x: -640, y: 105, z: -760, heading: -0.8 },
  { x: -300, y: 150, z: -1150, heading: 0.9 },
  { x: 330, y: 130, z: -1080, heading: 1.5 },
  { x: 760, y: 100, z: -700, heading: 2.2 },
  { x: 820, y: 125, z: -80, heading: 2.9 },
  { x: 380, y: 90, z: 420, heading: -2.6 },
];

// Rescue rafts waiting on the water for a supply crate each.
export const RAFTS = [
  { x: -560, z: 120, name: 'Raft Kite' },
  { x: 560, z: -240, name: 'Raft Heron' },
  { x: -120, z: -1420, name: 'Raft Lantern' },
];

export const LIGHTHOUSE = { x: -1250, z: 250 };
export const SUN_AZIMUTH = 1.15; // sunrise sits east-north-east, heading radians

/** Terrain height in metres at (x, z); negative is under water. */
export function heightAt(x, z) {
  let h = -13;
  for (const isle of ISLANDS) {
    const dx = x - isle.x;
    const dz = z - isle.z;
    const d2 = (dx * dx + dz * dz) / (isle.r * isle.r);
    if (d2 < 4) h += (isle.h + 13) * Math.exp(-d2 * 2.85);
  }
  // Gentle rice-terrace undulation on the land, kept off the water.
  if (h > 1) h += Math.sin(x * 0.021) * Math.cos(z * 0.017) * 2.2;
  // Flatten a shelf for each strip so a landing roll is honest.
  for (const strip of STRIPS) {
    const local = stripLocal(strip, x, z);
    const along = Math.abs(local.along);
    const across = Math.abs(local.across);
    // A flattened shelf plus a carved approach corridor along the centreline,
    // so final approach is over a valley, not into the island's shoulder.
    if (along < 660 && across < 150) {
      const t = smoothstep(150, 58, across) * smoothstep(660, 230, along);
      h = h * (1 - t) + strip.elev * t;
    }
  }
  return h;
}

/** Coordinates of a point in a strip's frame: along its heading, across it. */
export function stripLocal(strip, x, z) {
  const dx = x - strip.x;
  const dz = z - strip.z;
  const fx = Math.sin(strip.heading);
  const fz = -Math.cos(strip.heading);
  return { along: dx * fx + dz * fz, across: dx * -fz + dz * fx };
}

/** The strip a point is over (within the painted rectangle), or null. */
export function stripUnder(x, z) {
  for (const strip of STRIPS) {
    const local = stripLocal(strip, x, z);
    if (Math.abs(local.along) <= WORLD.stripLength / 2 && Math.abs(local.across) <= WORLD.stripWidth / 2) return strip;
  }
  return null;
}

/** Deterministic props: trees, houses, windmills, boats and dawn clouds. */
export function buildProps(seed = 7) {
  const rand = makeRandom(seed);
  const trees = [];
  const houses = [];
  for (let i = 0; i < 2600 && trees.length < 720; i += 1) {
    const x = (rand() * 2 - 1) * 1950;
    const z = (rand() * 2 - 1) * 1950;
    const h = heightAt(x, z);
    if (h > 3 && h < 46 && !stripUnder(x, z)) trees.push({ x, z, h, s: 0.75 + rand() * 0.9, lean: rand() * 0.24 - 0.12 });
  }
  for (const strip of STRIPS) {
    for (let i = 0; i < 14; i += 1) {
      const side = i % 2 === 0 ? 1 : -1;
      const along = -150 + rand() * 300;
      const across = side * (52 + rand() * 70);
      const fx = Math.sin(strip.heading);
      const fz = -Math.cos(strip.heading);
      const x = strip.x + fx * along + -fz * across;
      const z = strip.z + fz * along + fx * across;
      houses.push({ x, z, h: heightAt(x, z), rot: strip.heading + (rand() - 0.5) * 0.7, s: 0.8 + rand() * 0.7, roof: rand() });
    }
  }
  const windmills = [
    { x: 420, z: -1180 }, { x: 330, z: -1090 }, { x: 520, z: -1260 },
    { x: -1180, z: 180 }, { x: 1380, z: 640 },
  ].map((w) => ({ ...w, h: heightAt(w.x, w.z), phase: rand() * 6.28 }));
  const boats = [];
  for (let i = 0; i < 26; i += 1) {
    const x = (rand() * 2 - 1) * 1800;
    const z = (rand() * 2 - 1) * 1800;
    if (heightAt(x, z) < -4) boats.push({ x, z, heading: rand() * 6.28, speed: 2 + rand() * 3, hue: rand() });
  }
  const clouds = [];
  for (let i = 0; i < 46; i += 1) {
    clouds.push({
      x: (rand() * 2 - 1) * 2600, y: 240 + rand() * 260, z: (rand() * 2 - 1) * 2600,
      s: 90 + rand() * 190, drift: 1.5 + rand() * 2.5,
    });
  }
  return { trees, houses, windmills, boats, clouds };
}

/** Water sparkle strength at a grid cell: dawn glitter on the mirror. */
export function sparkleAt(x, z, time) {
  const cell = hash2(Math.round(x / 46), Math.round(z / 46));
  return Math.max(0, Math.sin(time * 1.7 + cell * 40)) ** 6;
}
