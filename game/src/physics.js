// physics.js — pure world rules: gravity, the floor, the stage walls and
// the boxes two fighters hit with. No DOM here, so a headless Node test can
// import this file and run a whole fight without a browser.

export const STAGE = {
  left: 56,
  right: 1224,
  groundY: 600,
  width: 1280,
  height: 720,
};

/** A fighter's hurt box: the body an attack must overlap to land. */
export function hurtBox(f) {
  const halfWidth = f.state === 'ko' ? 62 : 32;
  const height = f.state === 'ko' ? 46 : 188;
  return {
    x: f.x - halfWidth,
    y: f.y - height,
    w: halfWidth * 2,
    h: height,
  };
}

/** The box of an attack while it is active, reaching out from the attacker. */
export function attackBox(attacker, move) {
  const reach = move.range;
  const front = attacker.x + attacker.facing * 30;
  return {
    x: attacker.facing === 1 ? front : front - reach,
    y: attacker.y - move.height,
    w: reach,
    h: 96,
  };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** One step of vertical motion: gravity pulls, the rooftop floor catches. */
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

/** Keep a fighter inside the rooftop and out of the other fighter's body. */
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

/** True when the defender is facing the attacker (a block can read). */
export function defenderFacesAttacker(defender, attacker) {
  return Math.sign(attacker.x - defender.x) === defender.facing;
}
