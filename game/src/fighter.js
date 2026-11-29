// fighter.js — one fighter's state machine: idle, walk, crouch, jump,
// dash, attack, block, hit, blockstun, thrown, down, ko and win. It owns
// the super meter: landing hits, taking hits and blocking all build it, and
// a full meter unlocks the super. Pure logic, no drawing and no DOM.

import { MOVES, DASH, WALK_SPEED, JUMP_VELOCITY, GRAVITY, METER_MAX, moveTotalFrames } from './moves.js';
import { applyGravity } from './physics.js';

export class Fighter {
  constructor(def) {
    this.name = def.name;
    this.title = def.title;
    this.color = def.color;
    this.dark = def.dark;
    this.accent = def.accent;
    this.weapon = def.weapon; // 'fists' or 'blade'
    this.x = def.x;
    this.y = 600;
    this.vx = 0;
    this.vy = 0;
    this.facing = def.facing;
    this.hp = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.move = null;
    this.hasHit = false;
    this.stunFrames = 0;
    this.onGround = true;
    this.dashCooldown = 0;
    this.walkPhase = 0;
    this.blockHeld = false;
    this.crouchBlock = false;
  }

  get busy() {
    return (
      this.state === 'attack' ||
      this.state === 'airAttack' ||
      this.state === 'hit' ||
      this.state === 'blockstun' ||
      this.state === 'thrown' ||
      this.state === 'down' ||
      this.state === 'dash' ||
      this.state === 'ko' ||
      this.state === 'win'
    );
  }

  // True while the fighter can start a new move.
  get canAct() {
    return this.state === 'idle' || this.state === 'walk' || this.state === 'crouch' || this.state === 'block';
  }

  faceOpponent(opponent) {
    if (this.state === 'idle' || this.state === 'walk' || this.state === 'block' || this.state === 'crouch') {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }
  }

  // Build meter, clamped to a full bar.
  gainMeter(amount) {
    this.meter = Math.max(0, Math.min(METER_MAX, this.meter + amount));
  }

  startAttack(moveKey) {
    const move = MOVES[moveKey];
    if (!move) return false;
    if (move.kind === 'super') {
      if (this.meter < METER_MAX) return false;
      this.meter = 0;
    }
    this.move = move;
    this.state = this.onGround ? 'attack' : 'airAttack';
    this.stateFrame = 0;
    this.hasHit = false;
    this.vx = this.facing * move.lunge * 0.4;
    return true;
  }

  startBlock(crouching) {
    if (this.state !== 'block') {
      this.state = 'block';
      this.stateFrame = 0;
    }
    this.crouchBlock = crouching;
  }

  // A strike that lands. `blocked` means the guard held: only chip damage
  // and blockstun. A low strike is never blocked standing — the caller
  // decides that from the defender's crouch state.
  takeHit(move, blocked) {
    if (blocked) {
      this.hp = Math.max(0, this.hp - move.chip);
      this.state = 'blockstun';
      this.stateFrame = 0;
      this.stunFrames = move.blockstun;
      this.vx = -this.facing * move.knockback * 0.5;
      this.gainMeter(4);
    } else {
      this.hp = Math.max(0, this.hp - move.damage);
      this.state = 'hit';
      this.stateFrame = 0;
      this.stunFrames = move.hitstun;
      this.vx = -this.facing * move.knockback;
      this.gainMeter(6);
      if (this.hp <= 0) {
        this.state = 'ko';
        this.stateFrame = 0;
        this.vy = -6;
      }
    }
  }

  // A throw ignores every guard: the victim is lifted and slammed down.
  takeThrow(move, attacker) {
    this.hp = Math.max(0, this.hp - move.damage);
    this.state = 'thrown';
    this.stateFrame = 0;
    this.vy = -9;
    this.vx = attacker.facing * move.knockback * 0.7;
    this.gainMeter(6);
    if (this.hp <= 0) {
      this.state = 'ko';
      this.stateFrame = 0;
      this.vy = -6;
    }
  }

  winRound() {
    this.state = 'win';
    this.stateFrame = 0;
    this.vx = 0;
    this.vy = 0;
  }

  resetForRound(x, facing) {
    this.x = x;
    this.y = 600;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = 100;
    this.meter = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.move = null;
    this.hasHit = false;
    this.stunFrames = 0;
    this.onGround = true;
    this.dashCooldown = 0;
    this.crouchBlock = false;
  }

  // Advance one frame. `input` is the frame's read for this fighter.
  update(input, opponent) {
    this.stateFrame += 1;
    if (this.dashCooldown > 0) this.dashCooldown -= 1;
    this.blockHeld = Boolean(input.block);

    switch (this.state) {
      case 'ko':
      case 'win':
        this.vx *= 0.8;
        break;

      case 'hit':
      case 'blockstun':
        if (this.stateFrame >= (this.stunFrames || 10)) {
          this.state = 'idle';
          this.stateFrame = 0;
          this.vx = 0;
        }
        break;

      case 'thrown':
        if (this.onGround && this.vy === 0 && this.stateFrame > 4) {
          this.state = 'down';
          this.stateFrame = 0;
          this.vx = 0;
        }
        break;

      case 'down':
        if (this.stateFrame >= 45) {
          this.state = 'idle';
          this.stateFrame = 0;
        }
        break;

      case 'attack': {
        const total = moveTotalFrames(this.move);
        if (this.stateFrame >= total) {
          this.state = 'idle';
          this.stateFrame = 0;
          this.move = null;
          this.vx = 0;
        } else if (this.stateFrame < this.move.startup) {
          this.vx = this.facing * this.move.lunge * 0.15;
        } else {
          this.vx *= 0.7;
        }
        break;
      }

      case 'airAttack': {
        if (this.onGround) {
          this.state = 'idle';
          this.stateFrame = 0;
          this.move = null;
          this.vx = 0;
        }
        break;
      }

      case 'dash': {
        this.vx = this.facing * DASH.speed;
        if (this.stateFrame >= DASH.durationFrames) {
          this.state = 'idle';
          this.stateFrame = 0;
          this.vx = 0;
        }
        break;
      }

      case 'block': {
        this.vx = 0;
        this.crouchBlock = Boolean(input.crouch);
        if (!input.block || !this.onGround) {
          this.state = 'idle';
          this.stateFrame = 0;
          this.crouchBlock = false;
        }
        break;
      }

      case 'jump':
      case 'idle':
      case 'walk':
      case 'crouch':
      default: {
        if (!this.onGround) {
          this.state = 'jump';
        } else if (input.block) {
          this.startBlock(Boolean(input.crouch));
        } else if (input.super) {
          // A super needs a full meter; the call silently fails otherwise.
          if (this.startAttack('super')) break;
          this.state = 'idle';
        } else if (input.throw) {
          this.startAttack('throw');
        } else if (input.low) {
          this.startAttack('low');
        } else if (input.jab || input.heavy) {
          this.startAttack(this.onGround ? (input.jab ? 'jab' : 'heavy') : 'jumpKick');
        } else if (input.dash && this.dashCooldown <= 0) {
          this.state = 'dash';
          this.stateFrame = 0;
          this.dashCooldown = DASH.durationFrames + DASH.cooldownFrames;
        } else if (input.jump) {
          this.vy = JUMP_VELOCITY;
          this.onGround = false;
          this.state = 'jump';
          this.stateFrame = 0;
        } else if (input.crouch) {
          this.state = 'crouch';
          this.stateFrame = 0;
          this.vx = 0;
        } else if (input.left || input.right) {
          const dir = input.left ? -1 : 1;
          this.vx = dir * WALK_SPEED;
          this.state = 'walk';
          this.walkPhase += 1;
          this.faceOpponent(opponent);
        } else {
          this.vx = 0;
          this.state = 'idle';
          this.faceOpponent(opponent);
        }
        break;
      }
    }

    if (this.state === 'jump' && this.onGround) {
      this.state = 'idle';
      this.stateFrame = 0;
    }

    this.x += this.vx;
    applyGravity(this, GRAVITY);
  }
}

// The two original fighters: Ren, the crimson brawler, and Aoi, the azure blade.
export function makeFighters() {
  const ren = new Fighter({
    name: 'REN',
    title: 'Crimson Fist',
    color: '#e5383b',
    dark: '#7a1420',
    accent: '#ffb703',
    weapon: 'fists',
    x: 430,
    facing: 1,
  });
  const aoi = new Fighter({
    name: 'AOI',
    title: 'Azure Blade',
    color: '#2f7fe0',
    dark: '#123a6e',
    accent: '#7dd3fc',
    weapon: 'blade',
    x: 850,
    facing: -1,
  });
  return [ren, aoi];
}
