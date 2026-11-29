// fighter.js — one fighter's state machine: idle, walk, jump, dash, attack,
// block, hit, blockstun, ko and win. Pure logic, no drawing and no DOM, so
// the fight can be simulated headlessly. The game loop feeds it one input
// frame at a time and reads back events (hit, blocked, ko) to spark, shake
// and sound.

import { MOVES, DASH, WALK_SPEED, JUMP_VELOCITY, GRAVITY, moveTotalFrames } from './moves.js';
import { applyGravity } from './physics.js';

export const FIGHTER_HEIGHT = 188;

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
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.move = null;
    this.hasHit = false;
    this.onGround = true;
    this.dashCooldown = 0;
    this.walkPhase = 0;
    this.blockHeld = false;
  }

  get busy() {
    return (
      this.state === 'attack' ||
      this.state === 'airAttack' ||
      this.state === 'hit' ||
      this.state === 'blockstun' ||
      this.state === 'dash' ||
      this.state === 'ko' ||
      this.state === 'win'
    );
  }

  faceOpponent(opponent) {
    if (this.state === 'idle' || this.state === 'walk' || this.state === 'block') {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }
  }

  startAttack(moveId) {
    this.move = MOVES[moveId];
    this.state = this.onGround ? 'attack' : 'airAttack';
    this.stateFrame = 0;
    this.hasHit = false;
    this.vx = this.facing * this.move.lunge * 0.4;
  }

  startBlock() {
    if (this.state !== 'block') {
      this.state = 'block';
      this.stateFrame = 0;
    }
  }

  takeHit(move, blocked) {
    if (blocked) {
      this.hp = Math.max(0, this.hp - move.chip);
      this.state = 'blockstun';
      this.stateFrame = 0;
      this.stunFrames = move.blockstun;
      this.vx = -this.facing * move.knockback * 0.5;
    } else {
      this.hp = Math.max(0, this.hp - move.damage);
      this.state = 'hit';
      this.stateFrame = 0;
      this.stunFrames = move.hitstun;
      this.vx = -this.facing * move.knockback;
      if (this.hp <= 0) {
        this.state = 'ko';
        this.stateFrame = 0;
        this.vy = -6;
      }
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
    this.state = 'idle';
    this.stateFrame = 0;
    this.move = null;
    this.hasHit = false;
    this.onGround = true;
    this.dashCooldown = 0;
  }

  /** Advance one frame. `input` is {left,right,jump,jab,heavy,block,dash}. */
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
        if (!input.block || !this.onGround) {
          this.state = 'idle';
          this.stateFrame = 0;
        }
        break;
      }

      case 'jump':
      case 'idle':
      case 'walk':
      default: {
        if (!this.onGround) {
          this.state = 'jump';
        } else if (input.block) {
          this.startBlock();
        } else if (input.jab || input.heavy) {
          // An attack pressed mid-air becomes a jump kick.
          this.startAttack(this.onGround ? (input.jab ? 'jab' : 'heavy') : 'airKick');
        } else if (input.dash && this.dashCooldown <= 0) {
          this.state = 'dash';
          this.stateFrame = 0;
          this.dashCooldown = DASH.durationFrames + DASH.cooldownFrames;
        } else if (input.jump) {
          this.vy = JUMP_VELOCITY;
          this.onGround = false;
          this.state = 'jump';
          this.stateFrame = 0;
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

/** The two original fighters: Ren, the crimson brawler, and Aoi, the azure blade. */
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
