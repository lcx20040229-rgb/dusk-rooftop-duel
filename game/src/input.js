// input.js — two players, one keyboard. Player 1: WASD to move and jump,
// F jab, G heavy, H (or holding away) to block. Player 2: arrow keys,
// comma jab, period heavy, slash (or holding away) to block. Double-tap a
// walk direction to dash. Mouse click / Enter starts and restarts.

const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  jab: 'KeyF',
  heavy: 'KeyG',
  block: 'KeyH',
};

const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  jab: 'Comma',
  heavy: 'Period',
  block: 'Slash',
};

const DOUBLE_TAP_MS = 280;

export class DualInput {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.lastTapAt = new Map();
    this.dashQueued = [false, false];
    this.onConfirm = null;
    this.onAnyKey = null;
    this._keydown = (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      this.down.add(event.code);
      this.pressed.add(event.code);
      const now = performance.now();
      const last = this.lastTapAt.get(event.code);
      if (last !== undefined && now - last < DOUBLE_TAP_MS) {
        if (event.code === P1_KEYS.left || event.code === P1_KEYS.right) this.dashQueued[0] = true;
        if (event.code === P2_KEYS.left || event.code === P2_KEYS.right) this.dashQueued[1] = true;
      }
      this.lastTapAt.set(event.code, now);
      if (this.onAnyKey) this.onAnyKey();
      if ((event.code === 'Enter' || event.code === 'Space') && this.onConfirm) this.onConfirm();
    };
    this._keyup = (event) => {
      this.down.delete(event.code);
    };
    this._click = () => {
      if (this.onConfirm) this.onConfirm();
    };
    window.addEventListener('keydown', this._keydown);
    window.addEventListener('keyup', this._keyup);
    window.addEventListener('mousedown', this._click);
  }

  /** Read one frame of input for player `index` (0 or 1). */
  read(index, fighter, opponent) {
    const map = index === 0 ? P1_KEYS : P2_KEYS;
    const held = (code) => this.down.has(code);
    const hit = (code) => {
      if (this.pressed.has(code)) {
        this.pressed.delete(code);
        return true;
      }
      return false;
    };
    const away = opponent.x < fighter.x ? 'right' : 'left';
    const block = held(map.block) || held(map[away]);
    const dash = this.dashQueued[index];
    this.dashQueued[index] = false;
    return {
      left: held(map.left),
      right: held(map.right),
      jump: hit(map.jump),
      jab: hit(map.jab),
      heavy: hit(map.heavy),
      block,
      dash,
    };
  }

  /** Drop edge-triggered presses at the end of a frame. */
  endFrame() {
    this.pressed.clear();
  }
}
