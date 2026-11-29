// moves.js — the move table: every attack's reach, speed and recovery.
// The whole match-up is tuned from this one table: a jab is fast and short
// with almost no recovery, a heavy strike reaches far but leaves its user
// open for 12 frames, so reading the opponent pays off.

export const MOVES = {
  jab: {
    id: 'jab',
    label: 'Jab',
    damage: 4,
    chip: 0,
    range: 82,
    startup: 4,
    active: 3,
    recovery: 2,
    hitstun: 10,
    blockstun: 6,
    knockback: 4,
    lunge: 7,
    hitstop: 3,
    height: 132,
    color: '#ffd166',
  },
  heavy: {
    id: 'heavy',
    label: 'Heavy Strike',
    damage: 11,
    chip: 1,
    range: 126,
    startup: 12,
    active: 4,
    recovery: 12,
    hitstun: 18,
    blockstun: 10,
    knockback: 10,
    lunge: 16,
    hitstop: 5,
    height: 148,
    color: '#ff5d3b',
  },
  airKick: {
    id: 'airKick',
    label: 'Jump Kick',
    damage: 8,
    chip: 1,
    range: 92,
    startup: 6,
    active: 6,
    recovery: 0,
    hitstun: 14,
    blockstun: 8,
    knockback: 8,
    lunge: 0,
    hitstop: 4,
    height: 120,
    color: '#ffd166',
  },
};

export const DASH = { durationFrames: 12, speed: 13, cooldownFrames: 24 };
export const WALK_SPEED = 4.2;
export const JUMP_VELOCITY = -15.5;
export const GRAVITY = 0.85;
export const MAX_HP = 100;
export const ROUND_TIME_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;

/** Total frames of a move from its first startup frame to idle again. */
export function moveTotalFrames(move) {
  return move.startup + move.active + move.recovery;
}

/** True while the move is in its active (can-hit) window. */
export function moveIsActive(move, stateFrame) {
  return stateFrame >= move.startup && stateFrame < move.startup + move.active;
}
