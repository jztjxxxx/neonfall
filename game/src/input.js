// Keyboard and mouse state. The world reads a simple intent each step:
// move (-1..1), fire (held), plus one-shot flags the main loop consumes.

export class Input {
  constructor(canvas) {
    this.left = false;
    this.right = false;
    this.fire = false;
    this.mouseX = null;
    this.mouseDown = false;
    this.pressed = new Set();
    window.addEventListener('keydown', (event) => this.onKey(event, true));
    window.addEventListener('keyup', (event) => this.onKey(event, false));
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    });
    canvas.addEventListener('pointerdown', (event) => {
      this.mouseDown = true;
      this.mouseX = ((event.clientX - (canvas.getBoundingClientRect().left)) / canvas.clientWidth) * 1280;
      this.pressed.add('confirm');
    });
    window.addEventListener('pointerup', () => { this.mouseDown = false; });
    canvas.addEventListener('pointerleave', () => { this.mouseX = null; });
  }

  onKey(event, down) {
    const code = event.code;
    if (code === 'ArrowLeft' || code === 'KeyA') { this.left = down; event.preventDefault(); }
    if (code === 'ArrowRight' || code === 'KeyD') { this.right = down; event.preventDefault(); }
    if (code === 'Space' || code === 'KeyZ') {
      this.fire = down;
      if (down) this.pressed.add('confirm');
      event.preventDefault();
    }
    if (down && code === 'Enter') this.pressed.add('confirm');
    if (down && code === 'KeyP') this.pressed.add('pause');
    if (down && code === 'Escape') this.pressed.add('pause');
    if (down && code === 'KeyM') this.pressed.add('mute');
  }

  /** Movement intent: keys win; otherwise steer toward the mouse. */
  moveIntent(playerX) {
    if (this.left && !this.right) return -1;
    if (this.right && !this.left) return 1;
    if (this.mouseX !== null) {
      const delta = this.mouseX - playerX;
      if (Math.abs(delta) > 6) return Math.max(-1, Math.min(1, delta / 90));
    }
    return 0;
  }

  get firing() {
    return this.fire || this.mouseDown;
  }

  /** True once per press of the named one-shot action. */
  take(name) {
    if (!this.pressed.has(name)) return false;
    this.pressed.delete(name);
    return true;
  }
}
