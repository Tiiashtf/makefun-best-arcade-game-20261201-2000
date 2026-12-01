// The world: the whole game state and one fixed step of it. Screens are 'title',
// 'play' and 'over'; the step moves the player, fires bullets, steers enemies,
// resolves every collision, pays the score and opens the next wave. The same step
// drives the live game and the deterministic screenshot scenes.
import {
  FIELD, PLAYER, SCORE, COMBO, SURGE, ENEMY, speedForWave,
} from './config.js';
import { makeRng, clamp, approach } from './random.js';
import {
  spawnPlayerBullet, spawnEnemyOrb, spawnSpark, spawnExplosion, spawnRing, spawnPopup,
  updateBullets, updateOrbs, updateSparks, updateParticles, updatePopups,
} from './entities.js';
import { WaveDirector } from './waves.js';

export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_WAVE_CLEAR = 4;

export class World {
  constructor(seed, best = 0) {
    this.rng = makeRng(seed);
    this.best = best;
    this.reset();
  }

  reset() {
    this.screen = 'title';
    this.time = 0;
    this.score = 0;
    this.lives = PLAYER.startLives;
    this.wave = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.surge = 0;
    this.shake = 0;
    this.hitStop = 0;
    this.flash = 0;
    this.banner = null;
    this.player = {
      x: FIELD.width / 2,
      y: FIELD.height - 90,
      vx: 0,
      vy: 0,
      tilt: 0,
      invuln: 0,
      fireCd: 0,
    };
    this.bullets = [];
    this.orbs = [];
    this.enemies = [];
    this.sparks = [];
    this.particles = [];
    this.popups = [];
    this.stars = [];
    for (let i = 0; i < 90; i += 1) {
      this.stars.push({
        x: this.rng() * FIELD.width,
        y: this.rng() * FIELD.height,
        speed: 12 + this.rng() * 36,
        size: 0.6 + this.rng() * 1.8,
        phase: this.rng() * Math.PI * 2,
      });
    }
    this.director = new WaveDirector(this.rng);
    this.ambientTimer = 0;
    this.escaped = 0;
  }

  get multiplier() {
    return Math.min(COMBO.maxMultiplier, 1 + Math.floor(this.combo / COMBO.stepsPerLevel));
  }

  startGame() {
    this.reset();
    this.screen = 'play';
    this.director.startWave(1);
    this.showBanner(`WAVE 1`, 'clear the gloom — catch the sparks');
  }

  showBanner(text, sub) {
    this.banner = { text, sub: sub || '', timer: 2.2, age: 0 };
  }

  addScore(points, x, y, label) {
    this.score += points;
    if (x !== undefined) spawnPopup(this, x, y, label || `+${points}`, '#ffd166');
  }

  raiseCombo(amount) {
    this.combo += amount;
    this.comboTimer = COMBO.windowSeconds;
  }

  /** The surge nova: clears every orb, wounds every enemy on screen, spends the meter. */
  triggerSurge() {
    if (this.surge < SURGE.max || this.screen !== 'play') return false;
    this.surge = 0;
    this.flash = 0.35;
    this.shake = 14;
    spawnRing(this, this.player.x, this.player.y, '#4cc9f0');
    spawnRing(this, this.player.x, this.player.y, '#ffd166');
    for (const orb of this.orbs) spawnExplosion(this, orb.x, orb.y, '#ff4d6d', 3);
    this.orbs.length = 0;
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = this.enemies[i];
      enemy.hp -= SURGE.damage;
      if (enemy.hp <= 0) this.killEnemy(enemy, i, false);
    }
    return true;
  }

  killEnemy(enemy, index, byBullet = true) {
    this.enemies.splice(index, 1);
    const points = enemy.score * this.multiplier;
    this.addScore(points, enemy.x, enemy.y);
    this.raiseCombo(COMBO.perKill);
    this.surge = Math.min(SURGE.max, this.surge + SURGE.perKill);
    spawnExplosion(this, enemy.x, enemy.y, enemyColor(enemy.kind), enemy.kind === 'bulwark' ? 26 : 12);
    if (enemy.kind === 'bulwark') spawnRing(this, enemy.x, enemy.y, '#ef476f');
    const sparks = enemy.kind === 'bulwark' ? 8 : enemy.kind === 'weaver' ? 3 : enemy.kind === 'darter' ? 2 : 1;
    for (let i = 0; i < sparks; i += 1) {
      spawnSpark(this, enemy.x + (this.rng() - 0.5) * 36, enemy.y, SCORE.spark);
    }
    this.shake = Math.max(this.shake, enemy.kind === 'bulwark' ? 9 : 3);
    if (byBullet) this.audio?.explosion(enemy.kind === 'bulwark');
  }

  hitPlayer() {
    if (this.player.invuln > 0 || this.screen !== 'play') return 0;
    this.lives -= 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.shake = 16;
    this.hitStop = 0.09;
    this.flash = 0.22;
    spawnExplosion(this, this.player.x, this.player.y, '#7df9ff', 22);
    this.audio?.hurt();
    if (this.lives <= 0) {
      this.screen = 'over';
      if (this.score > this.best) this.best = this.score;
      this.audio?.gameOver();
      return EVENT_OVER;
    }
    this.player.invuln = PLAYER.invulnSeconds;
    this.player.x = FIELD.width / 2;
    this.player.y = FIELD.height - 90;
    this.player.vx = 0;
    this.player.vy = 0;
    return EVENT_HIT;
  }

  /** One fixed step. `input` is {mx, my, fire, surge, mouseX, mouseY, mouseActive}. */
  step(dt, input) {
    this.time += dt;
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      return 0;
    }
    this.shake = Math.max(0, this.shake - 40 * dt);
    this.flash = Math.max(0, this.flash - dt);
    if (this.banner) {
      this.banner.age += dt;
      this.banner.timer -= dt;
      if (this.banner.timer <= 0) this.banner = null;
    }
    this.updateStars(dt);
    if (this.screen === 'title') {
      this.updateAmbient(dt);
      updateParticles(this, dt);
      return 0;
    }
    if (this.screen !== 'play') {
      updateParticles(this, dt);
      updatePopups(this, dt);
      return 0;
    }

    let events = 0;
    this.updatePlayer(dt, input);
    this.director.update(this, dt);
    this.updateEnemies(dt);
    updateBullets(this, dt);
    updateOrbs(this, dt);
    updateSparks(this, dt);
    updateParticles(this, dt);
    updatePopups(this, dt);
    events |= this.resolveBulletHits();
    events |= this.resolvePlayerHits();
    events |= this.resolveSparkPickups();
    events |= this.resolveGraze();
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.director.queue.length === 0 && this.enemies.length === 0) {
      events |= this.clearWave();
    }
    return events;
  }

  updateStars(dt) {
    for (const star of this.stars) {
      star.y += star.speed * dt;
      if (star.y > FIELD.height) {
        star.y = -2;
        star.x = this.rng() * FIELD.width;
      }
    }
  }

  /** Title-screen drift: a few wisps float down behind the logo, nothing to dodge. */
  updateAmbient(dt) {
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = 1.4;
      this.enemies.push({
        kind: 'wisp', x: 60 + this.rng() * (FIELD.width - 120), y: -30,
        radius: 15, hp: 1, maxHp: 1, speed: 40 + this.rng() * 30, score: 0,
        phase: this.rng() * Math.PI * 2, fireTimer: 0, diveTimer: 0, diving: false,
        diveVx: 0, diveVy: 0, baseX: 0, ambient: true,
      });
      const last = this.enemies[this.enemies.length - 1];
      last.baseX = last.x;
    }
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = this.enemies[i];
      enemy.y += enemy.speed * dt;
      enemy.x = enemy.baseX + Math.sin(this.time * 1.2 + enemy.phase) * 30;
      if (enemy.y > FIELD.height + 40) this.enemies.splice(i, 1);
    }
  }

  updatePlayer(dt, input) {
    const player = this.player;
    player.invuln = Math.max(0, player.invuln - dt);
    player.fireCd -= dt;
    const keyboard = input.mx !== 0 || input.my !== 0;
    if (keyboard) {
      player.vx = approach(player.vx, input.mx * PLAYER.speed, PLAYER.accel * dt);
      player.vy = approach(player.vy, input.my * PLAYER.speed, PLAYER.accel * dt);
    } else if (input.mouseActive) {
      const dx = input.mouseX - player.x;
      const dy = input.mouseY - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const speed = Math.min(PLAYER.speed, dist * 8);
        player.vx = (dx / dist) * speed;
        player.vy = (dy / dist) * speed;
      } else {
        player.vx = approach(player.vx, 0, PLAYER.accel * dt);
        player.vy = approach(player.vy, 0, PLAYER.accel * dt);
      }
    } else {
      player.vx = approach(player.vx, 0, PLAYER.accel * dt);
      player.vy = approach(player.vy, 0, PLAYER.accel * dt);
    }
    player.x = clamp(player.x + player.vx * dt, 16, FIELD.width - 16);
    player.y = clamp(player.y + player.vy * dt, 70, FIELD.height - 16);
    player.tilt = clamp(player.vx / PLAYER.speed, -1, 1);
    if (input.fire && player.fireCd <= 0) {
      player.fireCd = PLAYER.fireInterval;
      const twin = this.multiplier >= 4;
      spawnPlayerBullet(this, player.x + (twin ? -8 : 0), player.y - 14, twin ? -0.4 : 0);
      if (twin) spawnPlayerBullet(this, player.x + 8, player.y - 14, 0.4);
      this.audio?.shoot();
    }
    if (input.surge && this.triggerSurge()) this.audio?.surge();
  }

  updateEnemies(dt) {
    const player = this.player;
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = this.enemies[i];
      if (enemy.kind === 'wisp') {
        enemy.y += enemy.speed * dt;
        enemy.x = enemy.baseX + Math.sin(this.time * 1.6 + enemy.phase) * 46;
      } else if (enemy.kind === 'darter') {
        if (!enemy.diving) {
          enemy.y += enemy.speed * 0.55 * dt;
          enemy.x = enemy.baseX + Math.sin(this.time * 3 + enemy.phase) * 18;
          enemy.diveTimer -= dt;
          if (enemy.diveTimer <= 0 && enemy.y > 20) {
            enemy.diving = true;
            const dx = player.x - enemy.x;
            const dy = player.y - enemy.y;
            const dist = Math.hypot(dx, dy) || 1;
            enemy.diveVx = (dx / dist) * 360;
            enemy.diveVy = (dy / dist) * 360;
          }
        } else {
          enemy.x += enemy.diveVx * dt;
          enemy.y += enemy.diveVy * dt;
        }
      } else if (enemy.kind === 'weaver') {
        enemy.y += enemy.speed * 0.5 * dt;
        enemy.x = enemy.baseX + Math.sin(this.time * 1.4 + enemy.phase) * 110;
        enemy.fireTimer -= dt;
        if (enemy.fireTimer <= 0 && enemy.y > 10 && enemy.y < 320) {
          enemy.fireTimer = 1.8 + this.rng() * 0.8;
          const dx = player.x - enemy.x;
          const dy = player.y - enemy.y;
          const dist = Math.hypot(dx, dy) || 1;
          const speed = 150 + this.wave * 6;
          spawnEnemyOrb(this, enemy.x, enemy.y + 10, (dx / dist) * speed, (dy / dist) * speed);
        }
      } else if (enemy.kind === 'bulwark') {
        enemy.y += (112 - enemy.y) * 0.7 * dt + 6 * dt;
        enemy.x = enemy.baseX + Math.sin(this.time * 0.7 + enemy.phase) * 60;
        enemy.fireTimer -= dt;
        if (enemy.fireTimer <= 0) {
          enemy.fireTimer = 2.6;
          for (let k = 0; k < 8; k += 1) {
            const angle = (k / 8) * Math.PI * 2 + enemy.phase;
            spawnEnemyOrb(this, enemy.x, enemy.y, Math.cos(angle) * 130, Math.sin(angle) * 130);
          }
        }
      }
      if (enemy.y > FIELD.height + 50 || enemy.y < -220 || enemy.x < -80 || enemy.x > FIELD.width + 80) {
        if (enemy.y > FIELD.height + 50) this.registerEscape(enemy);
        this.enemies.splice(i, 1);
      }
    }
  }

  resolveBulletHits() {
    for (let b = this.bullets.length - 1; b >= 0; b -= 1) {
      const bullet = this.bullets[b];
      for (let e = this.enemies.length - 1; e >= 0; e -= 1) {
        const enemy = this.enemies[e];
        const dx = bullet.x - enemy.x;
        const dy = bullet.y - enemy.y;
        const hitDist = enemy.radius + 5;
        if (dx * dx + dy * dy < hitDist * hitDist) {
          this.bullets.splice(b, 1);
          enemy.hp -= 1;
          spawnExplosion(this, bullet.x, bullet.y, '#ffd166', 2);
          if (enemy.hp <= 0) this.killEnemy(enemy, e);
          break;
        }
      }
    }
    return 0;
  }

  resolvePlayerHits() {
    if (this.player.invuln > 0) return 0;
    const player = this.player;
    for (const orb of this.orbs) {
      const dx = orb.x - player.x;
      const dy = orb.y - player.y;
      if (dx * dx + dy * dy < (PLAYER.radius + 6) * (PLAYER.radius + 6)) {
        return this.hitPlayer();
      }
    }
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = this.enemies[i];
      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      const hitDist = enemy.radius + PLAYER.radius - 2;
      if (dx * dx + dy * dy < hitDist * hitDist) {
        this.enemies.splice(i, 1);
        spawnExplosion(this, enemy.x, enemy.y, enemyColor(enemy.kind), 14);
        return this.hitPlayer();
      }
    }
    return 0;
  }

  resolveSparkPickups() {
    const player = this.player;
    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const spark = this.sparks[i];
      const dx = spark.x - player.x;
      const dy = spark.y - player.y;
      if (dx * dx + dy * dy < 26 * 26) {
        this.sparks.splice(i, 1);
        const points = spark.value * this.multiplier;
        this.addScore(points, spark.x, spark.y);
        this.raiseCombo(COMBO.perPickup);
        this.surge = Math.min(SURGE.max, this.surge + SURGE.perSpark);
        this.audio?.pickup(this.multiplier);
      }
    }
    return 0;
  }

  /** A near miss pays: an orb passing close without hitting raises the combo. */
  resolveGraze() {
    const player = this.player;
    for (const orb of this.orbs) {
      if (orb.grazed) continue;
      const dx = orb.x - player.x;
      const dy = orb.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 36 && dist > PLAYER.radius + 6) {
        orb.grazed = true;
        const points = SCORE.graze * this.multiplier;
        this.addScore(points, player.x, player.y - 24, `GRAZE +${points}`);
        this.raiseCombo(COMBO.perGraze);
        this.audio?.graze();
      }
    }
    return 0;
  }

  /** Gloom that slips past the bottom line eats the wave bonus and breaks the combo. */
  registerEscape(enemy) {
    this.escaped += 1;
    this.combo = 0;
    this.comboTimer = 0;
    spawnPopup(this, enemy.x, FIELD.height - 34, 'SLIPPED PAST', '#ff8c42');
  }

  clearWave() {
    const base = (SCORE.waveClearBase + SCORE.waveClearPerWave * this.wave) * this.multiplier;
    const bonus = Math.max(0, base - 50 * this.escaped);
    this.addScore(bonus, FIELD.width / 2, FIELD.height / 2 - 60, `WAVE CLEAR +${bonus}`);
    this.escaped = 0;
    this.wave += 1;
    this.showBanner(`WAVE ${this.wave}`, waveTaunt(this.wave));
    this.director.startWave(this.wave);
    this.audio?.waveClear();
    return EVENT_WAVE_CLEAR;
  }
}

function enemyColor(kind) {
  if (kind === 'wisp') return '#ff5d8f';
  if (kind === 'darter') return '#c77dff';
  if (kind === 'weaver') return '#ff8c42';
  return '#ef476f';
}

function waveTaunt(wave) {
  if (wave === 2) return 'darters join the gloom';
  if (wave === 3) return 'weavers open fire';
  if (wave === 4) return 'something big is coming';
  if (wave >= 7) return 'the gloom does not forgive';
  return 'faster. thicker. brighter.';
}
