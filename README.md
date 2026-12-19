[![make.fun](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/indraHA01/makefun-best-flight-game-20261219-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/indraHA01/makefun-best-flight-game-20261219-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

# Tideglass Courier — Dawn Post over the Mirror Delta

**Tideglass Courier** is an original chase-view seaplane flight game built for the [make.fun](https://make.fun/bounty/best-flight-game-20261219-1200) **best-flight-game-20261219-1200** bounty ("Make the best flight game"). It plays offline in desktop Chrome from static files — no build step, no network request, no library. Every pixel is drawn in code (a true 3D projection rendered on a 2D canvas) and every sound is synthesized with WebAudio: no borrowed art, no copied levels, no commercial names.

You fly the only courier seaplane in the Mirror Delta, a flooded archipelago of rice terraces, mangrove islands and glassy water that throws the sunrise back at you. The mail, the lanterns and the rescue rafts all wait on your flying.

## How to play

- **W/S or ↑/↓:** pitch the nose up / down
- **A/D or ←/→:** bank the wings (bank turns the nose)
- **Shift / Ctrl:** throttle up / down
- **F:** flaps · **G:** gear · **B:** drop a supply crate · **Space:** airbrake
- **Mouse:** hold the left button and steer with the cursor
- **1/2/3:** pick a sortie · **P:** pause · **M:** mute · **R:** restart

## The three sorties

1. **Lantern Ring Slalom** — thread all 8 golden lantern rings over the delta in order. Smooth banks beat fast ones; centred rings score more.
2. **Raft Rescue** — three rafts wait on the water under orange smoke columns. Drop one crate (B) into each painted circle; the crate keeps your speed, so lead the fall. Six crates in the hold.
3. **Storm Mail** — land at North Strip, then East Strip, then home, in gusting wind on a tight tank. Ground crews refuel you between legs.

## Flying it honestly

- Speed chases the throttle; diving buys speed, climbing spends it.
- Below stall speed the wing lets go: the nose drops, the airframe shakes, the warning sounds — push down, add power, recover. Flaps lower the stall.
- Landings are judged: on a painted strip or on the water, wings level, gentle sink. Terraces are never a runway, and the hull remembers every hard arrival.
- Fuel burns with throttle; an empty tank means a quiet glide to the mirror.
- Instruments are lit and live: compass ribbon with heading, speed and altitude tapes, artificial horizon, fuel/hull/throttle gauges, flap and gear lamps, vertical speed, a delta minimap and a bearing arrow to the next objective.

## The delta

Twelve hand-placed islands grown from analytic hills, three named strips with threshold markings and edge lanterns, a striped lighthouse sweeping its beam, windmills, coral-roofed villages with lit dawn windows, sailing boats, herons crossing the sunrise, and water that sparkles where the sun touches it.

## Running it

Serve the game locally with `node serve.ts`, then open http://localhost:8080 — or open `game/index.html` through any static file server. The hand-in program is `main.ts` (Node 22): it copies `game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the kit's vendored `vendor/makefun-game.ts`.

## Layout

- `game/src/world.js` — the delta: islands, strips, rings, rafts, props
- `game/src/flight.js` — the flight model: energy, stall, landing judgement
- `game/src/sortie.js` — the three sorties, objectives, crates, scoring
- `game/src/camera.js` — chase camera and perspective projection
- `game/src/render-sky.js` / `render-delta.js` / `render-plane.js` — dawn sky, terrain and props, the aeroplane
- `game/src/hud.js` — compass, tapes, attitude, gauges, minimap, screens
- `game/src/input.js` / `audio.js` / `shots.js` — controls, synthesized sound, screenshot scenes

## License

MIT — see `LICENSE`. Credit: indra.
