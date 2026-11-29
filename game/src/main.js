// main.js — boot, the 60 fps loop, round flow, hit resolution, hitstop,
// screen shake, sparks and the deterministic ?shot= staging used for the
// screenshots. The fight itself lives in fighter.js / moves.js / physics.js;
// this file only runs it and draws it.

import { Fighter, makeFighters } from './fighter.js';
import { MOVES, MAX_HP, ROUND_TIME_SECONDS, ROUNDS_TO_WIN, moveIsActive, moveTotalFrames } from './moves.js';
import { DualInput } from './input.js';
import { SoundBank } from './audio.js';
import { STAGE, hurtBox, attackBox, boxesOverlap, resolveBodies, defenderFacesAttacker } from './physics.js';
import { drawStage, drawFighter, drawSparks, drawFloaters } from './render.js';
import { drawHUD, drawBanners, drawTitle } from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const debugEl = document.getElementById('debug');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

export const game = {
  phase: 'title', // title | intro | fight | ko | roundEnd | matchEnd
  time: 0,
  fighters: makeFighters(),
  round: 1,
  timerFrames: ROUND_TIME_SECONDS * 60,
  hitstop: 0,
  shake: 0,
  slowmo: 0,
  bannerText: '',
  bannerSub: '',
  bannerFrames: 0,
  koShown: false,
  koSub: '',
  winner: null,
  roundWinner: null,
  particles: [],
  floaters: [],
  ghostHp: [MAX_HP, MAX_HP],
  frozen: false,
  errors: [],
};

const input = new DualInput();
const sounds = new SoundBank();
let lastTime = 0;
let accumulator = 0;

window.addEventListener('error', (event) => {
  game.errors.push(String(event.message || event.error));
});

input.onConfirm = () => {
  sounds.ensure();
  sounds.playSelect();
  if (game.phase === 'title') startMatch();
  else if (game.phase === 'matchEnd') startMatch();
};
input.onAnyKey = () => sounds.ensure();

function startMatch() {
  game.fighters[0].roundsWon = 0;
  game.fighters[1].roundsWon = 0;
  game.round = 1;
  startRound();
}

function startRound() {
  const [p1, p2] = game.fighters;
  p1.resetForRound(430, 1);
  p2.resetForRound(850, -1);
  game.ghostHp = [MAX_HP, MAX_HP];
  game.timerFrames = ROUND_TIME_SECONDS * 60;
  game.particles = [];
  game.floaters = [];
  game.hitstop = 0;
  game.shake = 0;
  game.slowmo = 0;
  game.koShown = false;
  game.winner = null;
  game.roundWinner = null;
  game.phase = 'intro';
  game.bannerText = `ROUND ${game.round}`;
  game.bannerSub = 'FIGHT!';
  game.bannerFrames = 75;
}

function endRound(winner, loser, byTimeout) {
  game.roundWinner = winner;
  winner.roundsWon += 1;
  game.phase = 'ko';
  game.slowmo = 55;
  game.koShown = true;
  game.koSub = byTimeout
    ? `TIME UP — ${winner.name} TAKES ROUND ${game.round}`
    : `${winner.name} WINS ROUND ${game.round}`;
  if (loser.hp > 0) loser.state = 'hit';
  winner.winRound();
  sounds.playKO();
  game.shake = 14;
}

function advanceAfterRound() {
  if (game.roundWinner && game.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
    game.phase = 'matchEnd';
    game.winner = game.roundWinner;
    game.bannerText = '';
  } else {
    game.round += 1;
    startRound();
  }
}

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function spawnSparks(x, y, color, count, big, seed) {
  const rand = seed === undefined ? Math.random : mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const speed = (big ? 7 : 4) * (0.5 + rand());
    game.particles.push({
      kind: i % 3 === 0 ? 'dot' : 'line',
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: big ? 26 : 16,
      maxLife: big ? 26 : 16,
      size: big ? 5 + rand() * 4 : 3 + rand() * 2,
      color: i % 4 === 0 ? '#ffffff' : color,
    });
  }
}

function addFloater(x, y, text, color, size) {
  game.floaters.push({ x, y, text, color, size: size || 30, life: 45, maxLife: 45 });
}

function updateParticles() {
  for (const p of game.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.25;
    p.life -= 1;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const t of game.floaters) {
    t.y -= 0.9;
    t.life -= 1;
  }
  game.floaters = game.floaters.filter((t) => t.life > 0);
}

/** Resolve one attacker's active frames against the other fighter. */
function resolveHits(attacker, defender, attackerIndex) {
  if (attacker.state !== 'attack' && attacker.state !== 'airAttack') return;
  if (!attacker.move || attacker.hasHit) return;
  if (!moveIsActive(attacker.move, attacker.stateFrame)) return;
  const box = attackBox(attacker, attacker.move);
  if (!boxesOverlap(box, hurtBox(defender))) return;
  attacker.hasHit = true;
  const blocked = defender.state === 'block' && defenderFacesAttacker(defender, attacker);
  const move = attacker.move;
  defender.takeHit(move, blocked);
  const contactX = defender.x + defender.facing * 26;
  const contactY = defender.y - 130;
  if (blocked) {
    spawnSparks(contactX, contactY, '#7dd3fc', 10, false);
    addFloater(contactX, contactY - 30, 'BLOCK', '#7dd3fc', 26);
    sounds.playBlock();
    game.hitstop = 2;
    game.shake = 3;
  } else {
    spawnSparks(contactX, contactY, move.color, move.id === 'heavy' ? 22 : 13, move.id === 'heavy');
    addFloater(contactX, contactY - 34, `-${move.damage}`, move.color, 34);
    sounds.playHit(move.id === 'heavy');
    game.hitstop = move.hitstop;
    game.shake = move.id === 'heavy' ? 9 : 5;
  }
  if (defender.hp <= 0 && defender.state === 'ko') {
    const winner = game.fighters[attackerIndex];
    endRound(winner, defender, false);
  }
}

function updateFightFrame() {
  const [p1, p2] = game.fighters;
  const in1 = params.get('bot') ? botInput(0, p1, p2) : input.read(0, p1, p2);
  const in2 = params.get('bot') ? botInput(1, p2, p1) : input.read(1, p2, p1);
  if (in1.jump) sounds.playJump();
  if (in2.jump) sounds.playJump();
  if (in1.dash || in2.dash) sounds.playDash();
  p1.update(in1, p2);
  p2.update(in2, p1);
  resolveBodies(p1, p2);
  resolveHits(p1, p2, 0);
  resolveHits(p2, p1, 1);
  input.endFrame();
}

function updateGhostBars() {
  for (let i = 0; i < 2; i++) {
    const hp = game.fighters[i].hp;
    if (game.ghostHp[i] > hp) game.ghostHp[i] = Math.max(hp, game.ghostHp[i] - 0.6);
    else game.ghostHp[i] = hp;
  }
}

function frame() {
  game.time += 1;

  if (!game.frozen) {
    if (game.hitstop > 0) {
      game.hitstop -= 1;
    } else if (game.phase === 'intro') {
      game.bannerFrames -= 1;
      if (game.bannerFrames <= 0) {
        game.phase = 'fight';
        game.bannerText = '';
      }
    } else if (game.phase === 'fight') {
      if (game.slowmo > 0) game.slowmo -= 1;
      updateFightFrame();
      game.timerFrames -= 1;
      if (game.timerFrames <= 0 && game.phase === 'fight') {
        const [p1, p2] = game.fighters;
        if (p1.hp === p2.hp) {
          startRound();
        } else {
          const winner = p1.hp > p2.hp ? p1 : p2;
          const loser = winner === p1 ? p2 : p1;
          endRound(winner, loser, true);
        }
      }
      updateParticles();
    } else if (game.phase === 'ko') {
      if (game.slowmo > 0) {
        game.slowmo -= 1;
      } else {
        game.phase = 'roundEnd';
        game.bannerFrames = 80;
      }
      updateParticles();
    } else if (game.phase === 'roundEnd') {
      game.bannerFrames -= 1;
      if (game.bannerFrames <= 0) advanceAfterRound();
      updateParticles();
    }
    updateGhostBars();
  }

  if (game.shake > 0) game.shake *= 0.86;
  if (game.shake < 0.4) game.shake = 0;

  render();
  if (debugEl && game.time % 30 === 0) {
    debugEl.textContent = JSON.stringify({
      phase: game.phase,
      round: game.round,
      p1hp: game.fighters[0].hp,
      p2hp: game.fighters[1].hp,
      p1x: Math.round(game.fighters[0].x),
      p2x: Math.round(game.fighters[1].x),
      p1state: game.fighters[0].state,
      p2state: game.fighters[1].state,
      errors: game.errors,
    });
  }
}

function render() {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawStage(ctx, game.time);
  const [p1, p2] = game.fighters;
  if (game.phase !== 'title') {
    // Draw the fighter further back first so the near one overlaps.
    const order = p1.y === p2.y ? (p1.x < p2.x ? [p2, p1] : [p1, p2]) : p1.y < p2.y ? [p2, p1] : [p1, p2];
    for (const f of order) drawFighter(ctx, f, game.time);
    drawSparks(ctx, game.particles);
    drawFloaters(ctx, game.floaters);
    drawHUD(ctx, game);
    drawBanners(ctx, game);
  } else {
    drawFighter(ctx, p1, game.time);
    drawFighter(ctx, p2, game.time);
    drawTitle(ctx, game);
  }
  ctx.restore();
}

function loop(timestamp) {
  const dt = Math.min(100, timestamp - lastTime);
  lastTime = timestamp;
  accumulator += dt;
  let steps = 0;
  while (accumulator >= 1000 / 60 && steps < 4) {
    accumulator -= 1000 / 60;
    steps += 1;
    frame();
  }
  if (steps === 4) accumulator = 0;
  requestAnimationFrame(loop);
}

// ---- deterministic screenshot staging (?shot=start|hit|block|ko) ----
// The scene is set with fixed numbers and the simulation is frozen, so the
// screenshot is a real render of the game's own code at a chosen moment.

function stageShot(name) {
  const [p1, p2] = game.fighters;
  game.phase = 'fight';
  game.frozen = true;
  game.bannerText = '';
  game.particles = [];
  game.floaters = [];
  if (name === 'start') {
    p1.resetForRound(480, 1);
    p2.resetForRound(800, -1);
    game.phase = 'intro';
    game.bannerText = 'ROUND 1';
    game.bannerSub = 'FIGHT!';
    game.bannerFrames = 45;
    game.timerFrames = 60 * 60;
  } else if (name === 'hit') {
    p1.resetForRound(580, 1);
    p2.resetForRound(740, -1);
    p1.hp = 62;
    game.ghostHp = [76, 100];
    p1.state = 'hit';
    p1.stateFrame = 2;
    p1.stunFrames = 18;
    p2.state = 'attack';
    p2.stateFrame = 13;
    p2.move = MOVES.heavy;
    p2.hasHit = true;
    spawnSparks(606, 470, '#ff5d3b', 26, true, 7);
    addFloater(606, 420, '-11', '#ff5d3b', 34);
    game.timerFrames = 42 * 60;
    game.shake = 0;
  } else if (name === 'block') {
    p1.resetForRound(580, 1);
    p2.resetForRound(740, -1);
    p1.hp = 96;
    game.ghostHp = [97, 100];
    p1.state = 'block';
    p1.stateFrame = 4;
    p2.state = 'attack';
    p2.stateFrame = 13;
    p2.move = MOVES.heavy;
    p2.hasHit = true;
    spawnSparks(606, 470, '#7dd3fc', 14, false, 11);
    addFloater(606, 420, 'BLOCK', '#7dd3fc', 26);
    game.timerFrames = 38 * 60;
    game.shake = 0;
  } else if (name === 'ko') {
    p1.resetForRound(560, 1);
    p2.resetForRound(780, -1);
    p1.hp = 58;
    p2.hp = 0;
    game.ghostHp = [58, 0];
    p1.roundsWon = 2;
    p2.roundsWon = 0;
    p1.state = 'win';
    p1.stateFrame = 10;
    p2.state = 'ko';
    p2.stateFrame = 20;
    game.phase = 'roundEnd';
    game.koShown = true;
    game.koSub = 'REN WINS ROUND 2';
    game.bannerFrames = 80;
    game.timerFrames = 31 * 60;
    game.shake = 0;
  }
  render();
}

// ---- bot driver (?bot=1): both fighters play themselves, so a headless
// browser run exercises the real loop, input path and hit resolution. ----
function botInput(index, me, opponent) {
  const dist = Math.abs(me.x - opponent.x);
  const toward = opponent.x > me.x ? 'right' : 'left';
  const t = game.time;
  const out = { left: false, right: false, jump: false, jab: false, heavy: false, block: false, dash: false };
  out[toward] = dist > 130;
  if (dist <= 150 && t % 48 < 3) out.jab = true;
  if (dist > 110 && dist <= 220 && t % 96 < 3) out.heavy = true;
  if (t % 120 >= 84 && t % 120 < 102) { out.block = true; out.left = false; out.right = false; }
  if (t % 300 === 0) out.jump = true;
  return out;
}

// ---- headless self-test (?selftest=1): runs the pure fight logic in-page
// (fresh fighters, scripted inputs, no live game state touched) and writes
// the verdict into #debug for the test runner to read. ----
function runSelfTest() {
  const checks = {};
  const idle = { left: false, right: false, jump: false, jab: false, heavy: false, block: false, dash: false };
  try {
    checks.moveFrames = moveTotalFrames(MOVES.jab) === 9 && moveTotalFrames(MOVES.heavy) === 28;

    // A blocked heavy chips 1 HP; an unblocked heavy deals 11.
    const [a, b] = makeFighters();
    a.x = 500; a.facing = 1;
    b.x = 560; b.facing = -1;
    b.state = 'block';
    a.startAttack('heavy');
    for (let f = 0; f < 20; f++) {
      a.update({ ...idle }, b);
      if (moveIsActive(a.move, a.stateFrame) && boxesOverlap(attackBox(a, a.move), hurtBox(b))) {
        b.takeHit(a.move, true);
        break;
      }
    }
    checks.blockChipsOne = b.hp === 99;
    const [c, d] = makeFighters();
    c.x = 500; c.facing = 1;
    d.x = 560; d.facing = -1;
    c.startAttack('heavy');
    for (let f = 0; f < 20; f++) {
      c.update({ ...idle }, d);
      if (moveIsActive(c.move, c.stateFrame) && boxesOverlap(attackBox(c, c.move), hurtBox(d))) {
        d.takeHit(c.move, false);
        break;
      }
    }
    checks.heavyDealsEleven = d.hp === 89;

    // A full scripted bout: walk together, trade blows, someone gets hurt.
    const [e, f2] = makeFighters();
    let hitLanded = false;
    let koHappened = false;
    for (let frame = 0; frame < 1500 && !koHappened; frame++) {
      const dist = Math.abs(e.x - f2.x);
      const inE = { ...idle, right: e.x < f2.x, jab: dist < 110 && frame % 20 === 0, heavy: dist >= 110 && dist < 170 && frame % 30 === 0 };
      const inF = { ...idle, left: f2.x > e.x, block: frame % 90 >= 60 && frame % 90 < 78 };
      e.update(inE, f2);
      f2.update(inF, e);
      resolveBodies(e, f2);
      for (const [att, def] of [[e, f2], [f2, e]]) {
        if ((att.state === 'attack' || att.state === 'airAttack') && att.move && !att.hasHit && moveIsActive(att.move, att.stateFrame)) {
          if (boxesOverlap(attackBox(att, att.move), hurtBox(def))) {
            att.hasHit = true;
            const blocked = def.state === 'block' && defenderFacesAttacker(def, att);
            def.takeHit(att.move, blocked);
          }
        }
      }
      if (e.hp < 100 || f2.hp < 100) hitLanded = true;
      if (e.hp <= 0 || f2.hp <= 0) koHappened = true;
    }
    checks.boutLandsHits = hitLanded;
    checks.boutEndsInKO = koHappened;
    checks.boutFinalHp = [e.hp, f2.hp];
  } catch (err) {
    checks.error = String(err && err.message ? err.message : err);
  }
  const passed = Object.values(checks).every((v) => v === true || Array.isArray(v));
  const verdict = { passed, checks };
  window.__selftest = verdict;
  if (debugEl) debugEl.textContent = JSON.stringify(verdict);
  return verdict;
}

if (shotName) {
  stageShot(shotName);
} else if (params.get('selftest')) {
  runSelfTest();
  startMatch();
} else if (params.get('bot')) {
  startMatch();
} else {
  const [p1, p2] = game.fighters;
  p1.x = 480;
  p2.x = 800;
}

render();
requestAnimationFrame((t) => {
  lastTime = t;
  requestAnimationFrame(loop);
});

export { Fighter };
