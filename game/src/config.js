// Tideglass Courier — every tuning number and colour in one place.
// A dawn seaplane game over the Mirror Delta: flooded rice terraces, mangrove
// islands and glassy water that throws the sunrise back at the pilot.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no flight rule depends on the screen size.

export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
export const FONT_MONO = '"SF Mono", "Cascadia Mono", Consolas, monospace';

// The delta at first light: peach sky, teal water, emerald terraces, coral roofs.
export const PALETTE = {
  skyTop: '#2c3e63',
  skyMid: '#8d9fc0',
  skyLow: '#f2a56b',
  horizon: '#f9dcb0',
  sunCore: '#fff3d6',
  sunGlow: 'rgba(255, 190, 110, 0.55)',
  deepWater: '#14586e',
  shallowWater: '#257d8c',
  mirrorWater: '#4aa8a8',
  sand: '#ecd9a8',
  terraceA: '#57a05e',
  terraceB: '#6db56a',
  terraceC: '#8cc476',
  mangrove: '#2e6b4f',
  rock: '#8a7a68',
  peak: '#cbb79b',
  coral: '#e2704e',
  cream: '#fdf6e3',
  ink: '#17303c',
  panel: 'rgba(13, 34, 44, 0.78)',
  panelEdge: 'rgba(253, 246, 227, 0.35)',
  gold: '#ffc94d',
  ringNext: '#ffd34d',
  ringLater: 'rgba(127, 232, 220, 0.75)',
  danger: '#ff5d47',
  ok: '#7be495',
  hudText: '#fdf6e3',
  hudDim: 'rgba(253, 246, 227, 0.62)',
};

// The aeroplane: a little glass-canopy courier seaplane, "the Tideglass".
export const PLANE = {
  maxSpeed: 72,          // m/s, flat out
  cruiseSpeed: 46,
  stallSpeed: 19,        // below this the wing lets go
  stallSpeedFlaps: 15,
  maxPitch: 0.62,        // radians
  maxBank: 1.05,
  pitchRate: 1.15,       // rad/s toward the stick
  bankRate: 2.4,
  turnRate: 0.62,        // yaw rad/s at full bank, scaled by speed
  gravitySink: 9.8,
  fuelSeconds: 420,      // a full tank at full throttle, scaled by throttle
  hullMax: 100,
};

export const WORLD = {
  size: 4200,            // the delta is a square this many metres across
  ceiling: 620,          // soft ceiling, metres
  ringRadius: 26,
  stripLength: 340,
  stripWidth: 34,
};

export const BEST_KEY = 'tideglass-courier.best';
