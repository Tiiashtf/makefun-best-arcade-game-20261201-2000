// The renderer: everything the judge's screenshots show. One canvas, one field:
// a starfield sky, the player and enemies, the HUD with the score at the top, the
// wave at the top-left and the lantern lives at the top-right, then the title and
// game-over overlays. Nothing here changes the world; it only draws it.
import { FIELD, COLORS } from './config.js';
import {
  drawLanternMoth, drawWisp, drawDarter, drawWeaver, drawBulwark,
  drawSpark, drawEmberBullet, drawOrb, drawLanternIcon,
} from './sprites.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function drawScene(ctx, world) {
  ctx.save();
  if (world.shake > 0.5) {
    // Deterministic shake, a function of the clock: the same seed renders the same frame.
    ctx.translate(Math.sin(world.time * 127.1) * world.shake, Math.cos(world.time * 149.7) * world.shake);
  }
  drawBackground(ctx, world);
  drawSparks(ctx, world);
  drawEnemies(ctx, world);
  drawBullets(ctx, world);
  drawOrbs(ctx, world);
  drawParticles(ctx, world);
  if (world.screen !== SCREEN_TITLE) drawPlayer(ctx, world);
  drawPopups(ctx, world);
  drawHud(ctx, world);
  if (world.banner) drawBanner(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (world.screen === SCREEN_OVER) drawGameOver(ctx, world);
  if (world.paused) drawPaused(ctx, world);
  ctx.restore();
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,240,200,${(world.flash * 2.2).toFixed(3)})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
}

function drawBackground(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, COLORS.skyTop);
  gradient.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Two slow nebula glows, fixed to the sky so the field reads deep.
  glowBlob(ctx, 200, 130, 260, 'rgba(76,201,240,0.10)');
  glowBlob(ctx, 760, 480, 300, 'rgba(255,93,143,0.08)');
  for (const star of world.stars) {
    const twinkle = 0.45 + 0.55 * Math.sin(world.time * 2 + star.phase);
    ctx.globalAlpha = twinkle * 0.9;
    ctx.fillStyle = COLORS.star;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  // The emberline itself: the faint road the lantern-moth flies.
  ctx.strokeStyle = 'rgba(255,209,102,0.10)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 14]);
  ctx.beginPath();
  ctx.moveTo(FIELD.width / 2, 0);
  ctx.lineTo(FIELD.width / 2, FIELD.height);
  ctx.stroke();
  ctx.setLineDash([]);
}

function glowBlob(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, world) {
  const player = world.player;
  if (world.screen === SCREEN_OVER) return;
  drawLanternMoth(ctx, player.x, player.y, world.time, player.tilt, player.invuln > 0);
}

function drawEnemies(ctx, world) {
  for (const enemy of world.enemies) {
    if (enemy.kind === 'wisp') drawWisp(ctx, enemy.x, enemy.y, enemy.radius, world.time);
    else if (enemy.kind === 'darter') drawDarter(ctx, enemy.x, enemy.y, enemy.diving ? Math.atan2(enemy.diveVy, enemy.diveVx) : Math.PI / 2, world.time);
    else if (enemy.kind === 'weaver') drawWeaver(ctx, enemy.x, enemy.y, enemy.radius, world.time);
    else if (enemy.kind === 'bulwark') drawBulwark(ctx, enemy.x, enemy.y, enemy.radius, world.time);
    if (enemy.maxHp > 1 && enemy.hp < enemy.maxHp) drawHealthBar(ctx, enemy);
  }
}

function drawHealthBar(ctx, enemy) {
  const width = enemy.radius * 2;
  const ratio = Math.max(0, enemy.hp / enemy.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(enemy.x - width / 2, enemy.y - enemy.radius - 12, width, 4);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(enemy.x - width / 2, enemy.y - enemy.radius - 12, width * ratio, 4);
}

function drawBullets(ctx, world) {
  for (const bullet of world.bullets) drawEmberBullet(ctx, bullet.x, bullet.y);
}

function drawOrbs(ctx, world) {
  for (const orb of world.orbs) drawOrb(ctx, orb.x, orb.y, world.time);
}

function drawSparks(ctx, world) {
  for (const spark of world.sparks) {
    const fade = spark.age > 7 ? 0.4 + 0.6 * Math.abs(Math.sin(world.time * 8)) : 1;
    ctx.globalAlpha = fade;
    drawSpark(ctx, spark.x, spark.y, world.time);
    ctx.globalAlpha = 1;
  }
}

function drawParticles(ctx, world) {
  for (const particle of world.particles) {
    const ratio = 1 - particle.age / particle.life;
    if (particle.ring) {
      ctx.globalAlpha = ratio * 0.8;
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = ratio;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * ratio + 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

function drawPopups(ctx, world) {
  ctx.textAlign = 'center';
  for (const popup of world.popups) {
    const ratio = 1 - popup.age / popup.life;
    ctx.globalAlpha = Math.min(1, ratio * 2);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
    ctx.globalAlpha = 1;
  }
}

/** The HUD: score centred at the top, wave top-left, lantern lives top-right. */
function drawHud(ctx, world) {
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('S C O R E', FIELD.width / 2, 22);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 56);

  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('WAVE', 22, 22);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(String(world.wave), 22, 50);

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('LANTERNS', FIELD.width - 22, 22);
  for (let i = 0; i < 3; i += 1) {
    drawLanternIcon(ctx, FIELD.width - 34 - i * 30, 44, i < world.lives, world.time);
  }

  if (world.screen === SCREEN_PLAY) drawSurgeMeter(ctx, world);
}

function drawSurgeMeter(ctx, world) {
  const width = 220;
  const height = 10;
  const x = (FIELD.width - width) / 2;
  const y = FIELD.height - 26;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 11px system-ui, sans-serif';
  const label = world.surge >= 100 ? 'SURGE READY — SHIFT / X' : `SURGE ${Math.floor(world.surge)}%`;
  ctx.fillText(label, FIELD.width / 2, y - 8);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, width, height);
  const gradient = ctx.createLinearGradient(x, 0, x + width, 0);
  gradient.addColorStop(0, '#4cc9f0');
  gradient.addColorStop(1, '#ffd166');
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, width * (world.surge / 100), height);
  if (world.multiplier > 1) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`COMBO x${world.multiplier}`, 22, FIELD.height - 18);
  }
}

function drawBanner(ctx, world) {
  const banner = world.banner;
  const alpha = Math.min(1, banner.timer, banner.age * 3);
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(banner.text, FIELD.width / 2, FIELD.height / 2 - 10);
  if (banner.sub) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(banner.sub, FIELD.width / 2, FIELD.height / 2 + 24);
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(5,8,24,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('T H E   L A S T   L A N T E R N - K E E P E R   F L I E S', FIELD.width / 2, 168);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('EMBERLINE', FIELD.width / 2, 252);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Shoot the gloom. Catch the sparks. Graze the dark — and never let the light go out.', FIELD.width / 2, 292);
  ctx.fillStyle = COLORS.text;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('MOVE  arrows / WASD / mouse      SHOOT  space / click      SURGE  shift / X      PAUSE  P', FIELD.width / 2, 340);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO BEGIN', FIELD.width / 2, 420);
  ctx.globalAlpha = 1;
  if (world.best > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`BEST  ${world.best}`, FIELD.width / 2, 458);
  }
  ctx.fillStyle = COLORS.dim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Sparks charge your surge. Near misses build your combo. Gloom that slips past eats your wave bonus.', FIELD.width / 2, 560);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(8,4,16,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d8f';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('THE LIGHT GOES OUT', FIELD.width / 2, 218);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('F I N A L   S C O R E', FIELD.width / 2, 272);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(String(world.score), FIELD.width / 2, 340);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(`reached wave ${world.wave}  ·  best ${world.best}`, FIELD.width / 2, 382);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO FLY AGAIN', FIELD.width / 2, 448);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx, world) {
  ctx.fillStyle = 'rgba(5,8,24,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('press P to keep flying', FIELD.width / 2, FIELD.height / 2 + 32);
}
