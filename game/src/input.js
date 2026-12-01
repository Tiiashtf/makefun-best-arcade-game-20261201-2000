// Keyboard and mouse, in one place. The game reads a plain input snapshot each step:
// a move vector (-1..1 on each axis), whether fire is held, and edge-triggered presses
// (surge, start, pause, mute) that fire once per key-down, never once per frame.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, down: false, movedAt: -Infinity, inside: false };
    this.canvas = canvas;
    this.onFirstGesture = null;
    this.attach(canvas);
  }

  attach(canvas) {
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keys.add(event.code);
      this.pressed.add(event.code);
      if (this.onFirstGesture) this.onFirstGesture();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = event.clientX - rect.left;
      this.mouse.y = event.clientY - rect.top;
      this.mouse.movedAt = performance.now();
      this.mouse.inside = true;
      if (this.onFirstGesture) this.onFirstGesture();
    });
    canvas.addEventListener('pointerdown', (event) => {
      this.mouse.down = true;
      if (this.onFirstGesture) this.onFirstGesture();
      event.preventDefault();
    });
    window.addEventListener('pointerup', () => {
      this.mouse.down = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  /** True once for the frame after the key went down. */
  consumePressed(code) {
    if (this.pressed.has(code)) {
      this.pressed.delete(code);
      return true;
    }
    return false;
  }

  /** Clear the edge set at the end of each frame so presses never leak into the next. */
  endFrame() {
    this.pressed.clear();
  }

  /** -1, 0 or 1 on each axis from arrows/WASD. */
  moveVector() {
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    const up = this.keys.has('ArrowUp') || this.keys.has('KeyW');
    const down = this.keys.has('ArrowDown') || this.keys.has('KeyS');
    return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
  }

  fireHeld() {
    return this.keys.has('Space') || this.mouse.down;
  }

  surgePressed() {
    return this.consumePressed('ShiftLeft') || this.consumePressed('ShiftRight')
      || this.consumePressed('KeyX') || this.consumePressed('KeyK');
  }

  startPressed() {
    return this.consumePressed('Enter') || this.consumePressed('Space');
  }
}
