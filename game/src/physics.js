// physics.js — the world rules for Dusk Rooftop Duel: gravity, the floor,
// the stage walls, and the boxes attacks hit with. Pure logic, no drawing
// and no DOM, so the fight can be simulated headlessly in a test.

export const STAGE = {
  left: 56,
  right: 1224,
  groundY: 600,
  width: 1280,
  height: 720,
};

export const FIGHTER_HALF_WIDTH = 32;
export const FIGHTER_HEIGHT = 188;
export const CROUCH_HEIGHT = 118;

// A fighter's hurt box: the body an attack must overlap to land. A
// crouching fighter is shorter; a downed one lies flat on the floor.
export function hurtBox(f) {
  if (f.state === 'ko' || f.state === 'down') {
    return { x: f.x - 62, y: f.y - 46, w: 124, h: 46 };
  }
  const height = f.state === 'crouch' || (f.state === 'block' && f.crouchBlock) || (f.state === 'attack' && f.move && f.move.crouch)
    ? CROUCH_HEIGHT
    : FIGHTER_HEIGHT;
  return { x: f.x - FIGHTER_HALF_WIDTH, y: f.y - height, w: FIGHTER_HALF_WIDTH * 2, h: height };
}

// The box of an attack while it is active, reaching out from the attacker.
// A low sweep rides along the floor; other strikes aim at chest height.
export function attackBox(attacker, move) {
  const front = attacker.x + attacker.facing * 30;
  const box = {
    x: attacker.facing === 1 ? front : front - move.range,
    y: attacker.y - 150,
    w: move.range,
    h: 96,
  };
  if (move.height === 'low') {
    box.y = attacker.y - 64;
    box.h = 64;
  }
  return box;
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// One step of vertical motion: gravity pulls, the rooftop floor catches.
export function applyGravity(f, gravity) {
  f.vy += gravity;
  f.y += f.vy;
  if (f.y >= STAGE.groundY) {
    f.y = STAGE.groundY;
    f.vy = 0;
    f.onGround = true;
  } else {
    f.onGround = false;
  }
}

// Keep both fighters inside the rooftop and out of each other's body.
export function resolveBodies(a, b) {
  a.x = Math.max(STAGE.left, Math.min(STAGE.right, a.x));
  b.x = Math.max(STAGE.left, Math.min(STAGE.right, b.x));
  const minGap = 64;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap && a.onGround && b.onGround) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x = Math.max(STAGE.left, a.x - push * dir);
    b.x = Math.min(STAGE.right, b.x + push * dir);
  }
}

// True when the defender is facing the attacker, so a block can read.
export function defenderFacesAttacker(defender, attacker) {
  return Math.sign(attacker.x - defender.x) === defender.facing;
}
