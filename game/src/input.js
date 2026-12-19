// Keyboard and mouse for the pilot. Keys are read as a held set each frame;
// one-shot actions (drop, flaps, pause...) arrive as named presses the main
// loop drains. Holding the mouse button steers toward the cursor.

export function makeInput(canvas) {
  const held = new Set();
  const presses = [];
  const mouse = { down: false, x: 0.5, y: 0.5 };

  const KEY_ACTIONS = {
    KeyB: 'drop', KeyF: 'flaps', KeyG: 'gear', KeyP: 'pause', KeyM: 'mute',
    KeyR: 'restart', Enter: 'start', Space: 'brake-press',
    Digit1: 'sortie-0', Digit2: 'sortie-1', Digit3: 'sortie-2',
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat && KEY_ACTIONS[event.code]) presses.push(KEY_ACTIONS[event.code]);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (event) => {
    mouse.down = true;
    mouse.x = event.clientX / window.innerWidth;
    mouse.y = event.clientY / window.innerHeight;
    presses.push('start');
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });
  window.addEventListener('pointermove', (event) => {
    mouse.x = event.clientX / window.innerWidth;
    mouse.y = event.clientY / window.innerHeight;
  });

  const any = (...codes) => codes.some((code) => held.has(code));

  return {
    /** Continuous stick + throttle for this frame. */
    read() {
      let pitch = (any('KeyW', 'ArrowUp') ? 1 : 0) + (any('KeyS', 'ArrowDown') ? -1 : 0);
      let roll = (any('KeyD', 'ArrowRight') ? 1 : 0) + (any('KeyA', 'ArrowLeft') ? -1 : 0);
      if (mouse.down) {
        roll += Math.max(-1, Math.min(1, (mouse.x - 0.5) * 2.6));
        pitch += Math.max(-1, Math.min(1, (0.46 - mouse.y) * 2.6));
      }
      return {
        pitch: Math.max(-1, Math.min(1, pitch)),
        roll: Math.max(-1, Math.min(1, roll)),
        throttle: (any('ShiftLeft', 'ShiftRight') ? 1 : 0) + (any('ControlLeft', 'ControlRight') ? -1 : 0),
        brake: any('Space'),
      };
    },
    /** Drain one-shot presses since the last frame. */
    drainPresses() {
      return presses.splice(0, presses.length);
    },
  };
}
