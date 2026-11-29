// render.js — everything drawn: the dusk rooftop stage and the two
// fighters as hand-drawn vector silhouettes, plus sparks, floating damage
// numbers and the super flash. No image files, no external art: every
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

  // Rooftop props: an air-conditioning box on the left, a blinking antenna
  // and a water tower on the right, dark against the sunset.
  ctx.fillStyle = '#241633';
  ctx.fillRect(70, 520, 110, 80);
  ctx.fillStyle = '#160f26';
  ctx.fillRect(86, 540, 78, 6);
  ctx.fillRect(86, 560, 78, 6);
  ctx.strokeStyle = '#160f26';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(1150, 600);
  ctx.lineTo(1150, 420);
  ctx.stroke();
  ctx.fillStyle = Math.floor(time / 30) % 2 === 0 ? '#ff5d3b' : '#7a1420';
  ctx.beginPath();
  ctx.arc(1150, 412, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#160f26';
  ctx.fillRect(1000, 470, 90, 130);
  ctx.beginPath();
  ctx.moveTo(990, 470);
  ctx.lineTo(1100, 470);
  ctx.lineTo(1078, 430);
  ctx.lineTo(1012, 430);
  ctx.closePath();
  ctx.fill();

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

// Draw one fighter in the pose its state machine is in. The pose must read
// at a glance: a low sweep crouches low with a leg along the floor, a throw
// reaches both arms forward, a super glows, a crouch block ducks low.
export function drawFighter(ctx, f, time) {
  const x = f.x;
  const y = f.y;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(time * 0.08 + f.x) * 2 : 0;
  const lean = f.state === 'hit' ? -0.32 * dir : f.state === 'block' ? 0.1 * dir : 0;
  const isLow = f.state === 'attack' && f.move && f.move.key === 'low';
  const isThrow = f.state === 'attack' && f.move && f.move.key === 'throw';
  const isSuper = f.state === 'attack' && f.move && f.move.key === 'super';
  const crouching = f.state === 'crouch' || (f.state === 'block' && f.crouchBlock) || isLow;
  const crouch = crouching ? 62 : f.state === 'attack' && f.move && f.move.key === 'heavy' ? 8 : 0;

  // Ground shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, STAGE.groundY + 8, f.state === 'ko' || f.state === 'down' ? 78 : 46, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // A full meter burns around the fighter: the super is ready.
  if (f.meter >= 100 && f.state !== 'ko' && f.state !== 'down') {
    const pulse = 0.25 + 0.12 * Math.sin(time * 0.2);
    ctx.fillStyle = `rgba(255, 183, 3, ${pulse})`;
    ctx.beginPath();
    ctx.arc(x, y - 95, 108, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(lean);

  if (f.state === 'ko' || f.state === 'down') {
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

  if (f.state === 'thrown') {
    // Flung upside down through the air, limbs flailing.
    ctx.rotate(2.6);
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.moveTo(-20, -10);
    ctx.lineTo(20, -10);
    ctx.lineTo(16, -72);
    ctx.lineTo(-16, -72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath();
    ctx.arc(4, -88, 15, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, 0, -20, -26, 10, 14, f.dark);
    limb(ctx, 0, -20, 24, 8, 14, f.dark);
    limb(ctx, 0, -66, 22, -52, 12, f.color);
    limb(ctx, 0, -66, -20, -58, 12, f.dark);
    ctx.restore();
    return;
  }

  const hipY = -96 + crouch;
  const shoulderY = -158 + crouch;
  const headY = -176 + crouch;

  // Legs: stance, walk cycle, jump tuck, the low sweep along the floor,
  // or the planted lunge of a heavy strike.
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase * 0.55) * 16 : 0;
  const airborne = !f.onGround;
  if (isLow) {
    limb(ctx, 0, hipY, -30 * dir, 0, 15, f.dark);
    limb(ctx, 0, hipY, 88 * dir, -8, 15, f.dark);
  } else if (f.state === 'attack' && f.move && f.move.key === 'heavy') {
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
  if (isSuper) {
    // Both arms raised, energy crackling between the fists.
    const wave = Math.sin(time * 0.3) * 6;
    limb(ctx, 0, shoulderY + 8, -18 * dir, shoulderY - 56 + wave, 12, f.color);
    limb(ctx, 0, shoulderY + 8, 20 * dir, shoulderY - 58 - wave, 12, f.color);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(2 * dir, shoulderY - 64, 12 + wave * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(2 * dir, shoulderY - 64, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (isThrow) {
    // Both arms reach forward to grab.
    limb(ctx, 0, shoulderY + 8, 46 * dir, shoulderY - 4, 13, f.color);
    limb(ctx, 0, shoulderY + 8, 44 * dir, shoulderY + 24, 13, f.dark);
  } else if (f.state === 'block') {
    limb(ctx, 0, shoulderY + 8, 34 * dir, shoulderY - 6, 12, f.color);
    limb(ctx, 0, shoulderY + 8, 30 * dir, shoulderY + 22, 12, f.dark);
    ctx.strokeStyle = f.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(34 * dir, shoulderY + 8, 16, -1.2, 1.2);
    ctx.stroke();
  } else if (f.state === 'attack' && f.move) {
    const extend = f.move.key === 'heavy' ? 108 : isLow ? 88 : 62;
    const armY = shoulderY + (f.move.key === 'heavy' ? 4 : 10);
    limb(ctx, 0, shoulderY + 8, extend * dir, armY, 13, f.color);
    limb(ctx, 0, shoulderY + 8, -14 * dir, shoulderY + 26, 12, f.dark);
    if (f.weapon === 'blade') {
      // Aoi's practice blade flashes out on a heavy strike.
      ctx.strokeStyle = '#dbeafe';
      ctx.lineWidth = f.move.key === 'heavy' ? 7 : 5;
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

// Hit sparks: a starburst of lines plus hot dots, frozen mid-burst.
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

// Floating combat text: damage numbers, BLOCK and THROW callouts.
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

// The full-screen white flash of a super landing.
export function drawSuperFlash(ctx, alpha) {
  if (alpha <= 0) return;
  ctx.fillStyle = `rgba(255, 240, 200, ${alpha})`;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}
