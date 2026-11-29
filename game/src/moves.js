// moves.js — the v2 move table for Dusk Rooftop Duel.
// Every move has distinct reach and recovery, and the three new v2 systems
// live here: a low sweep that beats a standing guard, a throw that beats
// every guard, and a full-meter super. Numbers are frames at 60 fps;
// damage is hit points out of 100; meter is out of 100.

export const MAX_HP = 100;
export const METER_MAX = 100;
export const ROUND_TIME_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const WALK_SPEED = 4.2;
export const JUMP_VELOCITY = -15.5;
export const GRAVITY = 0.85;
export const DASH = { durationFrames: 12, speed: 13, cooldownFrames: 24 };

export const MOVES = {
  jab: {
    key: 'jab', label: 'Jab', kind: 'strike', height: 'mid',
    startup: 4, active: 3, recovery: 2,
    range: 56, damage: 4, hitstop: 3, knockback: 3, chip: 0, meter: 8,
    hitstun: 10, blockstun: 6, lunge: 7, crouch: false,
  },
  heavy: {
    key: 'heavy', label: 'Heavy Strike', kind: 'strike', height: 'mid',
    startup: 10, active: 4, recovery: 12,
    range: 82, damage: 11, hitstop: 6, knockback: 9, chip: 1, meter: 10,
    hitstun: 18, blockstun: 10, lunge: 16, crouch: false,
  },
  jumpKick: {
    key: 'jumpKick', label: 'Jump Kick', kind: 'strike', height: 'mid',
    startup: 5, active: 5, recovery: 6,
    range: 64, damage: 8, hitstop: 5, knockback: 7, chip: 1, meter: 8,
    hitstun: 14, blockstun: 8, lunge: 0, crouch: false,
  },
  low: {
    key: 'low', label: 'Low Sweep', kind: 'strike', height: 'low',
    startup: 9, active: 4, recovery: 16,
    range: 74, damage: 8, hitstop: 6, knockback: 8, chip: 1, meter: 10,
    hitstun: 16, blockstun: 9, lunge: 10, crouch: true,
  },
  throw: {
    key: 'throw', label: 'Throw', kind: 'throw', height: 'throw',
    startup: 5, active: 3, recovery: 24,
    range: 48, damage: 10, hitstop: 8, knockback: 12, chip: 0, meter: 12,
    hitstun: 30, blockstun: 0, lunge: 6, crouch: false,
  },
  super: {
    key: 'super', label: 'Super — Dusk Breaker', kind: 'super', height: 'mid',
    startup: 12, active: 6, recovery: 20,
    range: 118, damage: 26, hitstop: 14, knockback: 18, chip: 3, meter: 0,
    hitstun: 30, blockstun: 16, lunge: 22, crouch: false,
  },
};

// Look a move up by its key; null when the key names no move.
export function moveByKey(key) {
  return Object.prototype.hasOwnProperty.call(MOVES, key) ? MOVES[key] : null;
}

// Total frames from the first input until the fighter can act again.
export function moveTotalFrames(move) {
  return move.startup + move.active + move.recovery;
}

// Is this move in its active (hitting) window on this attack frame?
export function moveIsActive(move, attackFrame) {
  return attackFrame >= move.startup && attackFrame < move.startup + move.active;
}
