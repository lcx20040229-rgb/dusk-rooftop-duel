// render.js — everything drawn: the dusk rooftop stage and the two fighters
// as hand-drawn vector silhouettes. No image files, no external art: every
// pixel is code, so the look is original by construction.

import { STAGE } from './physics.js';

const SKY_TOP = '#2b1b4d';
const SKY_MID = '#7a2e5d';
const SKY_LOW = '#e8734a';

export function drawStage(ctx, time) {
  const { width: W, height: H } = ctx.canvas;
  const sky = ctx.createLinearGradient(0, 0, 0, 620);
  sky.addColorStop(0, SKY_TOP);
  sky.addColorStop(0.55, SKY_MID);
  sky.addColorStop(1, SKY_LOW);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 620);

  // Low sun, half-sunk behind the skyline.
  ctx.fillStyle = '#ffb703';
  ctx.beginPath();
  ctx.arc(640, 520, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 183, 3, 0.18)';
  ctx.beginPath();
  ctx.arc(640, 520, 96, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds, slow and dim so the fighters stay the subject.
  ctx.fillStyle = 'rgba(43, 27, 77, 0.55)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 360 + time * 0.12) % 1500) - 120;
    const cy = 96 + i * 52;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 120, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 70, cy + 8, 84, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // City skyline silhouettes with a few lit windows.
  ctx.fillStyle = '#1d1230';
  const buildings = [
    [0, 420, 150, 200], [140, 470, 120, 150], [250, 400, 170, 220],
    [410, 480, 110, 140], [510, 430, 150, 190], [650, 470, 130, 150],
    [770, 410, 160, 210], [920, 480, 120, 140], [1030, 440, 140, 180],
    [1160, 490, 120, 130],
  ];
  for (const [x, y, w, h] of buildings) {
    ctx.fillRect(x, y, w, 620 - y);
  }
  ctx.fillStyle = 'rgba(255, 190, 90, 0.75)';
  for (let i = 0; i < 26; i++) {
    const bx = (i * 97) % 1240 + 14;
    const by = 440 + ((i * 53) % 130);
    ctx.fillRect(bx, by, 7, 10);
  }

  // Bamboo grove at the right edge, dark against the sunset.
  ctx.strokeStyle = '#160f26';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = 1180 + i * 22;
    ctx.beginPath();
    ctx.moveTo(bx, 620);
    ctx.quadraticCurveTo(bx + 8 - i * 6, 420, bx + 26 - i * 10, 300 - i * 14);
    ctx.stroke();
  }
  ctx.fillStyle = '#160f26';
  for (let i = 0; i < 5; i++) {
    const bx = 1180 + i * 22 + 20 - i * 8;
    const by = 320 - i * 16;
    ctx.beginPath();
    ctx.ellipse(bx, by, 34, 9, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rooftop floor: dark tiles with a warm edge where the sun hits.
  ctx.fillStyle = '#3a2a4d';
  ctx.fillRect(0, 600, W, 120);
  ctx.fillStyle = '#57406e';
  for (let x = 0; x < W; x += 64) {
    ctx.fillRect(x, 600, 2, 120);
  }
  ctx.fillStyle = '#e8734a';
  ctx.fillRect(0, 600, W, 4);
  ctx.fillStyle = 'rgba(255, 183, 3, 0.35)';
  ctx.fillRect(0, 604, W, 2);
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** Draw one fighter in the pose its state machine is in. */
export function drawFighter(ctx, f, time) {
  const x = f.x;
  const y = f.y;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(time * 0.08 + f.x) * 2 : 0;
  const lean = f.state === 'hit' ? -0.32 * dir : f.state === 'block' ? 0.1 * dir : 0;
  const crouch = f.state === 'block' ? 14 : f.state === 'attack' && f.move?.id === 'heavy' ? 8 : 0;

  // Ground shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, STAGE.groundY + 8, f.state === 'ko' ? 78 : 46, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(lean);

  if (f.state === 'ko') {
    // Lying flat, arm flung out, stars circling.
    ctx.fillStyle = f.dark;
    ctx.fillRect(-62, -26, 124, 26);
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(66, -18, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.accent;
    ctx.fillRect(52, -34, 26, 5);
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 3; i++) {
      const a = time * 0.06 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(66 + Math.cos(a) * 26, -44 + Math.sin(a) * 10, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const hipY = -96 + crouch;
  const shoulderY = -158 + crouch;
  const headY = -176 + crouch;

  // Legs: stance, walk cycle, jump tuck, or the extended kick of an attack.
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase * 0.55) * 16 : 0;
  const airborne = !f.onGround;
  if (f.state === 'attack' && f.move?.id === 'heavy') {
    limb(ctx, 0, hipY, -26 * dir, 0, 15, f.dark);
    limb(ctx, 0, hipY, 52 * dir, -6, 15, f.dark);
  } else if (f.state === 'airAttack' || airborne) {
    limb(ctx, 0, hipY, -18 * dir, -34, 14, f.dark);
    limb(ctx, 0, hipY, 30 * dir, -18, 14, f.dark);
  } else {
    limb(ctx, 0, hipY, -20 * dir + walkSwing, 0, 15, f.dark);
    limb(ctx, 0, hipY, 22 * dir - walkSwing, 0, 15, f.dark);
  }

  // Torso: a bold coloured gi, belt at the waist.
  ctx.fillStyle = f.color;
  ctx.beginPath();
  ctx.moveTo(-20, hipY);
  ctx.lineTo(20, hipY);
  ctx.lineTo(16, shoulderY);
  ctx.lineTo(-16, shoulderY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = f.dark;
  ctx.fillRect(-20, hipY - 8, 40, 7);
  ctx.fillStyle = f.accent;
  ctx.fillRect(-20, hipY - 8, 40, 2);

  // Arms and weapon, posed per state.
  if (f.state === 'block') {
    limb(ctx, 0, shoulderY + 8, 34 * dir, shoulderY - 6, 12, f.color);
    limb(ctx, 0, shoulderY + 8, 30 * dir, shoulderY + 22, 12, f.dark);
    ctx.strokeStyle = f.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(34 * dir, shoulderY + 8, 16, -1.2, 1.2);
    ctx.stroke();
  } else if (f.state === 'attack' && f.move) {
    const extend = f.move.id === 'heavy' ? 108 : 62;
    const armY = shoulderY + (f.move.id === 'heavy' ? 4 : 10);
    limb(ctx, 0, shoulderY + 8, extend * dir, armY, 13, f.color);
    limb(ctx, 0, shoulderY + 8, -14 * dir, shoulderY + 26, 12, f.dark);
    if (f.weapon === 'blade') {
      // Aoi's practice blade flashes out on a heavy strike.
      ctx.strokeStyle = '#dbeafe';
      ctx.lineWidth = f.move.id === 'heavy' ? 7 : 5;
      ctx.beginPath();
      ctx.moveTo(extend * dir, armY);
      ctx.lineTo((extend + 58) * dir, armY - 14);
      ctx.stroke();
    } else {
      ctx.fillStyle = f.accent;
      ctx.beginPath();
      ctx.arc(extend * dir, armY, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.state === 'win') {
    const wave = Math.sin(time * 0.12) * 6;
    limb(ctx, 0, shoulderY + 8, 18 * dir, shoulderY - 52 + wave, 12, f.color);
    limb(ctx, 0, shoulderY + 8, -16 * dir, shoulderY + 24, 12, f.dark);
  } else if (f.state === 'hit') {
    limb(ctx, 0, shoulderY + 8, -26 * dir, shoulderY - 10, 12, f.color);
    limb(ctx, 0, shoulderY + 8, -20 * dir, shoulderY + 28, 12, f.dark);
  } else {
    const guardBob = Math.sin(time * 0.09 + f.x) * 3;
    limb(ctx, 0, shoulderY + 8, 26 * dir, shoulderY + 2 + guardBob, 12, f.color);
    limb(ctx, 0, shoulderY + 8, 20 * dir, shoulderY + 28, 12, f.dark);
  }

  // Head with a headband whose tails flutter.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(4 * dir, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.color;
  ctx.fillRect(-12, headY - 12, 30, 7);
  ctx.fillStyle = f.accent;
  ctx.beginPath();
  ctx.moveTo(-12, headY - 9);
  ctx.lineTo(-30 - Math.sin(time * 0.15) * 5, headY - 2);
  ctx.lineTo(-12, headY - 4);
  ctx.closePath();
  ctx.fill();
  // Eyes: determined, looking at the opponent.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(10 * dir, headY - 1, 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Hit sparks: a starburst of lines plus hot dots, frozen mid-burst. */
export function drawSparks(ctx, particles) {
  for (const p of particles) {
    const life = p.life / p.maxLife;
    ctx.globalAlpha = Math.max(0, life);
    if (p.kind === 'line') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 3.2, p.y - p.vy * 3.2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * life + 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** Floating combat text: damage numbers and BLOCK callouts. */
export function drawFloaters(ctx, floaters) {
  for (const t of floaters) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.font = `900 ${t.size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(20, 8, 30, 0.9)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}
