// Keyboard driving plus mouse: hold to accelerate, pointer side steers.
export class Controls {
  constructor(canvas, hooks) {
    this.keys = new Set();
    this.mouseDown = false;
    this.mouseX = 640;
    this.hooks = hooks;
    addEventListener('keydown', e => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) hooks.key(e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    canvas.addEventListener('pointerdown', e => {
      this.mouseDown = true;
      this.mouseX = this.toCanvasX(canvas, e);
      hooks.pointer(this.mouseX, this.toCanvasY(canvas, e));
    });
    canvas.addEventListener('pointermove', e => { this.mouseX = this.toCanvasX(canvas, e); });
    addEventListener('pointerup', () => { this.mouseDown = false; });
  }
  toCanvasX(canvas, e) {
    const r = canvas.getBoundingClientRect();
    return (e.clientX - r.left) / r.width * canvas.width;
  }
  toCanvasY(canvas, e) {
    const r = canvas.getBoundingClientRect();
    return (e.clientY - r.top) / r.height * canvas.height;
  }
  read() {
    const k = this.keys;
    let steer = 0;
    if (k.has('ArrowLeft') || k.has('KeyA')) steer -= 1;
    if (k.has('ArrowRight') || k.has('KeyD')) steer += 1;
    if (this.mouseDown && steer === 0) {
      steer = Math.max(-1, Math.min(1, (this.mouseX - 640) / 260));
    }
    return {
      steer,
      throttle: k.has('ArrowUp') || k.has('KeyW') || this.mouseDown,
      brake: k.has('ArrowDown') || k.has('KeyS'),
      drift: k.has('ShiftLeft') || k.has('ShiftRight') || k.has('KeyK'),
    };
  }
}
