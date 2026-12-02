// Canvas drawing for NEONFALL: a neon void, geometric shards, a glowing skiff.
// Everything is drawn from the world's state each frame; nothing is simulated here.

import { FIELD, FONT, PALETTE, PLAYER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function polygon(ctx, x, y, radius, sides, rotation) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const angle = rotation + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawShard(ctx, item) {
  const colour = PALETTE[item.kind] || '#ffffff';
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.shadowColor = colour;
  ctx.shadowBlur = 14;
  ctx.fillStyle = colour;
  ctx.strokeStyle = '#0b0e1a';
  ctx.lineWidth = 2;
  if (item.kind === 'drifter') {
    polygon(ctx, 0, 0, item.radius, 4, Math.PI / 4 + item.phase * 0.3);
    ctx.fill(); ctx.stroke();
  } else if (item.kind === 'weaver') {
    polygon(ctx, 0, 0, item.radius, 3, Math.PI / 2 + Math.sin(item.phase) * 0.4);
    ctx.fill(); ctx.stroke();
  } else if (item.kind === 'bulwark') {
    polygon(ctx, 0, 0, item.radius, 6, item.phase * 0.2);
    ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    polygon(ctx, 0, 0, item.radius * 0.55, 6, -item.phase * 0.2);
    ctx.fillStyle = '#ffd7d7';
    ctx.fill();
    // Damage cracks show as the inner core shrinks.
    if (item.hp < 3) {
      ctx.fillStyle = colour;
      polygon(ctx, 0, 0, item.radius * 0.3, 6, 0);
      ctx.fill();
    }
  } else if (item.kind === 'splitter' || item.kind === 'mini') {
    ctx.beginPath();
    ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = '#eaffef';
    ctx.fill();
  }
  ctx.restore();
}

function drawSkiff(ctx, world) {
  const player = world.player;
  if (!player.alive) return;
  if (player.invulnerable > 0 && Math.floor(world.time * 14) % 2 === 0) return;
  const { x, y } = player;
  ctx.save();
  ctx.translate(x, y);
  // Engine glow flickers behind the hull.
  const flicker = 8 + Math.sin(world.time * 31) * 3;
  ctx.fillStyle = 'rgba(87, 247, 255, 0.35)';
  ctx.beginPath();
  ctx.moveTo(-7, 14);
  ctx.lineTo(0, 14 + flicker + 8);
  ctx.lineTo(7, 14);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 16;
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(0, -PLAYER.height / 2 - 6);
  ctx.lineTo(PLAYER.width / 2, PLAYER.height / 2);
  ctx.lineTo(10, PLAYER.height / 2 - 8);
  ctx.lineTo(-10, PLAYER.height / 2 - 8);
  ctx.lineTo(-PLAYER.width / 2, PLAYER.height / 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(0, -2, 5, 0, Math.PI * 2);
  ctx.fill();
  if (player.shield) {
    ctx.strokeStyle = PALETTE.coreShield;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.75 + Math.sin(world.time * 6) * 0.2;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawHud(ctx, world, best) {
  ctx.fillStyle = 'rgba(7, 9, 18, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, 54);
  ctx.font = `600 11px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'center';
  ctx.fillText('S C O R E', FIELD.width / 2, 13);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 30px ${FONT}`;
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 44);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(`WAVE ${Math.max(1, world.wave)}`, FIELD.width - 22, 36);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 14px ${FONT}`;
  ctx.fillText(`BEST ${Math.max(best, world.score)}`, 22, 20);
  // Lives as little skiffs in the top-left corner.
  for (let i = 0; i < world.lives; i += 1) {
    const x = 34 + i * 34;
    const y = 40;
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.moveTo(x, y - 9);
    ctx.lineTo(x + 10, y + 8);
    ctx.lineTo(x - 10, y + 8);
    ctx.closePath();
    ctx.fill();
  }
  if (world.player.weapon > 1) {
    ctx.fillStyle = PALETTE.coreWeapon;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText(`GUN MK ${world.player.weapon}`, 130, 20);
  }
}

export function draw(ctx, world, screen, best, muted) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  // Starfield and the defence line at the floor.
  for (const star of world.stars) {
    ctx.fillStyle = PALETTE.star;
    ctx.globalAlpha = star.size === 2 ? 0.9 : 0.45;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.floorY + 44);
  ctx.lineTo(FIELD.width, FIELD.floorY + 44);
  ctx.stroke();

  for (const item of world.items) {
    if (!item.active) continue;
    if (item.kind === 'spark') {
      ctx.fillStyle = PALETTE[item.colour] || '#ffffff';
      ctx.globalAlpha = Math.max(0, item.phase * 1.6);
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (item.kind === 'bolt') {
      ctx.fillStyle = PALETTE.bullet;
      ctx.shadowColor = PALETTE.bullet;
      ctx.shadowBlur = 10;
      ctx.fillRect(item.x - 3, item.y - 9, 6, 18);
      ctx.shadowBlur = 0;
    } else if (item.kind === 'shardBolt') {
      ctx.fillStyle = PALETTE.bolt;
      ctx.shadowColor = PALETTE.bolt;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (item.kind.startsWith('core')) {
      const colour = PALETTE[item.kind];
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(item.phase * 0.4);
      ctx.shadowColor = colour;
      ctx.shadowBlur = 14;
      ctx.fillStyle = colour;
      polygon(ctx, 0, 0, item.radius, item.kind === 'coreShield' ? 20 : 4, 0);
      ctx.fill();
      ctx.restore();
    } else {
      drawShard(ctx, item);
    }
  }

  drawSkiff(ctx, world);
  ctx.restore();

  drawHud(ctx, world, best);

  if (world.bannerTimer > 0 && screen === SCREEN_PLAY) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 54px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.fillText(`WAVE ${world.wave}`, FIELD.width / 2, 300);
    ctx.globalAlpha = 1;
  }

  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(7, 9, 18, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.player;
    ctx.font = `900 96px ${FONT}`;
    ctx.shadowColor = PALETTE.player;
    ctx.shadowBlur = 30;
    ctx.fillText('NEONFALL', FIELD.width / 2, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 25px ${FONT}`;
    ctx.fillText('The drift shards are falling. Hold the line.', FIELD.width / 2, 310);
    ctx.font = `500 21px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Move: arrow keys, A/D, or the mouse      Fire: hold Space or the mouse button', FIELD.width / 2, 380);
    ctx.fillText('Catch falling cores to upgrade your gun, raise a shield, or win a life back.', FIELD.width / 2, 414);
    ctx.fillText('Shards that slip past the line burn your score. A hit costs a life. You have three.', FIELD.width / 2, 448);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText('Press ENTER or click to play', FIELD.width / 2, 520);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 19px ${FONT}`;
      ctx.fillText(`Best score so far: ${best}`, FIELD.width / 2, 560);
    }
  }

  if (screen === SCREEN_OVER) {
    ctx.fillStyle = 'rgba(7, 9, 18, 0.68)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `900 76px ${FONT}`;
    ctx.fillText('GAME OVER', FIELD.width / 2, 260);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 34px ${FONT}`;
    ctx.fillText(`Final score: ${world.score}`, FIELD.width / 2, 340);
    ctx.font = `600 23px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`You held the line for ${world.wave} wave${world.wave === 1 ? '' : 's'} · Best: ${Math.max(best, world.score)}`, FIELD.width / 2, 382);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 25px ${FONT}`;
    ctx.fillText('Press ENTER or click to play again', FIELD.width / 2, 470);
  }

  if (muted) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('SOUND OFF (M)', FIELD.width - 22, FIELD.height - 16);
  }
}
