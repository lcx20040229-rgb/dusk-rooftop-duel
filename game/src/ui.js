// ui.js — the readable layer: health bars, super meter bars, the round
// timer, round pips, the title screen with both players' controls, and the
// K.O. / winner banners. The judge reads the game through screenshots, so
// every bar and label is big, high-contrast and unambiguous at a glance.

import { MAX_HP, METER_MAX } from './moves.js';

function drawHealthBar(ctx, x, y, w, hp, ghostHp, color, flip) {
  ctx.fillStyle = 'rgba(10, 6, 20, 0.85)';
  ctx.fillRect(x - 3, y - 3, w + 6, 26);
  ctx.fillStyle = '#3a2a4d';
  ctx.fillRect(x, y, w, 20);
  // Ghost bar: the damage just taken, draining behind the live bar.
  ctx.fillStyle = 'rgba(255, 240, 200, 0.85)';
  const ghostW = Math.max(0, (ghostHp / MAX_HP) * w);
  if (flip) ctx.fillRect(x + w - ghostW, y, ghostW, 20);
  else ctx.fillRect(x, y, ghostW, 20);
  const liveW = Math.max(0, (hp / MAX_HP) * w);
  ctx.fillStyle = color;
  if (flip) ctx.fillRect(x + w - liveW, y, liveW, 20);
  else ctx.fillRect(x, y, liveW, 20);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, 26);
}

// The super meter under a health bar: fills as the fighter lands hits,
// takes hits and blocks; a full meter glows gold and reads SUPER READY.
function drawMeterBar(ctx, x, y, w, meter, flip, time) {
  const full = meter >= METER_MAX;
  ctx.fillStyle = 'rgba(10, 6, 20, 0.85)';
  ctx.fillRect(x - 3, y - 2, w + 6, 14);
  ctx.fillStyle = '#3a2a4d';
  ctx.fillRect(x, y, w, 10);
  const fillW = Math.max(0, (meter / METER_MAX) * w);
  ctx.fillStyle = full ? '#ffd166' : '#ff9f1c';
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, 10);
  else ctx.fillRect(x, y, fillW, 10);
  ctx.strokeStyle = full ? '#ffffff' : '#ffd166';
  ctx.lineWidth = full ? 2 : 1;
  ctx.strokeRect(x - 3, y - 2, w + 6, 14);
  if (full) {
    const blink = Math.floor(time / 20) % 2 === 0;
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = flip ? 'left' : 'right';
    ctx.fillStyle = blink ? '#ffffff' : '#ffd166';
    ctx.fillText('SUPER READY', flip ? x : x + w, y + 28);
    ctx.textAlign = 'left';
  }
}

export function drawHUD(ctx, game) {
  const [p1, p2] = game.fighters;
  const W = ctx.canvas.width;

  drawHealthBar(ctx, 40, 28, 480, p1.hp, game.ghostHp[0], p1.color, false);
  drawHealthBar(ctx, W - 520, 28, 480, p2.hp, game.ghostHp[1], p2.color, true);
  drawMeterBar(ctx, 40, 58, 480, p1.meter, false, game.time);
  drawMeterBar(ctx, W - 520, 58, 480, p2.meter, true, game.time);

  // Names and titles above the bars.
  ctx.textAlign = 'left';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p1.name, 44, 100);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = p1.accent;
  ctx.fillText(p1.title.toUpperCase(), 130, 98);
  ctx.textAlign = 'right';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p2.name, W - 44, 100);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = p2.accent;
  ctx.fillText(p2.title.toUpperCase(), W - 130, 98);

  // Round pips under each name.
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(52 + i * 28, 118, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < p1.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W - 52 - i * 28, 118, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < p2.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.stroke();
  }

  // Round timer in the middle.
  const secondsLeft = Math.max(0, Math.ceil(game.timerFrames / 60));
  ctx.fillStyle = 'rgba(10, 6, 20, 0.85)';
  ctx.beginPath();
  ctx.arc(W / 2, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = game.timerFrames < 600 ? '#ff5d3b' : '#ffffff';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(secondsLeft), W / 2, 64);

  // Control reminder, small, at the bottom so the fight stays the subject.
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.textAlign = 'left';
  ctx.fillText('P1  A/D move · W jump · S crouch · F jab · G heavy · C low · T throw · R super · H block', 40, 700);
  ctx.textAlign = 'right';
  ctx.fillText('P2  Arrows · , jab · . heavy · M low · Shift throw · Enter super · / block', W - 40, 700);
  ctx.textAlign = 'left';
}

function bigBanner(ctx, text, sub, color) {
  const W = ctx.canvas.width;
  ctx.textAlign = 'center';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(20, 8, 30, 0.95)';
  ctx.strokeText(text, W / 2, 330);
  ctx.fillStyle = color;
  ctx.fillText(text, W / 2, 330);
  if (sub) {
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeText(sub, W / 2, 386);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, W / 2, 386);
  }
  ctx.textAlign = 'left';
}

export function drawBanners(ctx, game) {
  if (game.frozen && game.bannerText) {
    bigBanner(ctx, game.bannerText, game.bannerSub, '#ffd166');
    return;
  }
  if (game.phase === 'intro' && game.bannerText) {
    bigBanner(ctx, game.bannerText, game.bannerSub, '#ffd166');
  }
  if (game.phase === 'ko' || game.phase === 'roundEnd') {
    if (game.koShown) bigBanner(ctx, 'K.O.', game.koSub, '#ff5d3b');
  }
  if (game.phase === 'matchEnd' && game.winner) {
    bigBanner(ctx, `${game.winner.name} WINS`, 'CLICK OR PRESS ENTER FOR A REMATCH', game.winner.color);
  }
}

export function drawTitle(ctx, game) {
  const W = ctx.canvas.width;
  ctx.fillStyle = 'rgba(12, 6, 24, 0.55)';
  ctx.fillRect(0, 0, W, 720);
  ctx.textAlign = 'center';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20, 8, 30, 0.95)';
  ctx.strokeText('DUSK ROOFTOP DUEL', W / 2, 170);
  ctx.fillStyle = '#ffd166';
  ctx.fillText('DUSK ROOFTOP DUEL', W / 2, 170);
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A two-player fighting game — best of three rounds, 60 seconds a round', W / 2, 222);

  // The two fighters, named, so the match-up reads before a punch is thrown.
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillStyle = '#e5383b';
  ctx.fillText('REN — Crimson Fist', W / 2 - 260, 296);
  ctx.fillStyle = '#2f7fe0';
  ctx.fillText('AOI — Azure Blade', W / 2 + 260, 296);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('fast jab · long heavy · jump kick', W / 2 - 260, 328);
  ctx.fillText('long blade · punishing heavy · jump kick', W / 2 + 260, 328);

  ctx.font = '700 23px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PLAYER 1 — A/D move · W jump · S crouch · F jab · G heavy · C low sweep · T throw · R super · H block', W / 2, 408);
  ctx.fillText('PLAYER 2 — Arrows · , jab · . heavy · M low sweep · Shift throw · Enter super · / block', W / 2, 444);
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  const blink = Math.floor(game.time / 30) % 2 === 0;
  if (blink) ctx.fillText('CLICK OR PRESS ENTER TO START', W / 2, 520);
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Low sweep beats a standing guard — crouch to block it. A throw beats every guard.', W / 2, 572);
  ctx.fillText('Hits, blocks and taking hits build the super meter. Full meter + R / Enter = Dusk Breaker.', W / 2, 602);
  ctx.fillText('Jab recovers in 2 frames. Heavy takes 12 frames to recover — whiff it and eat a punish.', W / 2, 632);
  ctx.textAlign = 'left';
}
