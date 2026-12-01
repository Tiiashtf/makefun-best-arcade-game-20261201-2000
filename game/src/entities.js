// The small things that fly: player bullets, enemy orbs, sparks, particles and the
// floating score popups. Each has a spawn function and an update function; the world
// owns the arrays and calls the updates every step.
import { FIELD, PLAYER } from './config.js';
import { clamp, range } from './random.js';

/** A player bullet, always travelling up. */
export function spawnPlayerBullet(state, x, y, sideways) {
  state.bullets.push({ x, y, vx: sideways * 60, vy: -PLAYER.bulletSpeed });
}

/** An enemy orb, travelling in any direction. */
export function spawnEnemyOrb(state, x, y, vx, vy) {
  state.orbs.push({ x, y, vx, vy, grazed: false });
}

/** A spark pickup dropped by a kill, worth `value` points when caught. */
export function spawnSpark(state, x, y, value) {
  state.sparks.push({
    x: clamp(x, 12, FIELD.width - 12),
    y,
    vy: 55,
    sway: range(state.rng, 0, Math.PI * 2),
    swaySpeed: range(state.rng, 1.2, 2.4),
    value,
    age: 0,
  });
}

/** A burst of glowing fragments at (x, y): the death of anything. */
export function spawnExplosion(state, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = range(state.rng, 0, Math.PI * 2);
    const speed = range(state.rng, 40, 260);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: range(state.rng, 0.35, 0.8),
      age: 0,
      size: range(state.rng, 2, 5),
      color,
    });
  }
}

/** A short-lived ring that expands from a surge or a big kill. */
export function spawnRing(state, x, y, color) {
  state.particles.push({ ring: true, x, y, life: 0.5, age: 0, size: 8, color });
}

/** Floating text at (x, y): score gains, "GRAZE", "WAVE CLEAR". */
export function spawnPopup(state, x, y, text, color) {
  state.popups.push({ x: clamp(x, 60, FIELD.width - 60), y, text, color, life: 0.9, age: 0 });
}

export function updateBullets(state, dt) {
  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    const bullet = state.bullets[i];
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    if (bullet.y < -20 || bullet.x < -20 || bullet.x > FIELD.width + 20) state.bullets.splice(i, 1);
  }
}

export function updateOrbs(state, dt) {
  for (let i = state.orbs.length - 1; i >= 0; i -= 1) {
    const orb = state.orbs[i];
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    if (orb.y < -24 || orb.y > FIELD.height + 24 || orb.x < -24 || orb.x > FIELD.width + 24) {
      state.orbs.splice(i, 1);
    }
  }
}

export function updateSparks(state, dt) {
  for (let i = state.sparks.length - 1; i >= 0; i -= 1) {
    const spark = state.sparks[i];
    spark.age += dt;
    spark.sway += spark.swaySpeed * dt;
    spark.y += spark.vy * dt;
    spark.x += Math.sin(spark.sway) * 26 * dt;
    // A spark the player almost catches drifts toward them: the magnet.
    const dx = state.player.x - spark.x;
    const dy = state.player.y - spark.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 78 && dist > 0.01) {
      spark.x += (dx / dist) * 150 * dt;
      spark.y += (dy / dist) * 150 * dt;
    }
    if (spark.y > FIELD.height + 16 || spark.age > 9) state.sparks.splice(i, 1);
  }
}

export function updateParticles(state, dt) {
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const particle = state.particles[i];
    particle.age += dt;
    if (particle.ring) {
      particle.size += 620 * dt;
    } else {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 1 - 2.4 * dt;
      particle.vy *= 1 - 2.4 * dt;
    }
    if (particle.age >= particle.life) state.particles.splice(i, 1);
  }
}

export function updatePopups(state, dt) {
  for (let i = state.popups.length - 1; i >= 0; i -= 1) {
    const popup = state.popups[i];
    popup.age += dt;
    popup.y -= 42 * dt;
    if (popup.age >= popup.life) state.popups.splice(i, 1);
  }
}
