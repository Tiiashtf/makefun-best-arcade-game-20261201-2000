// The screenshot scenes behind ?shot=start|play|surge|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot — dodge the nearest threat, chase the nearest spark, fire always — so the
// frame is what a short game really looks like, and the same seed always gives the
// same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const SURGE_LIMIT_SECONDS = 90;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/** The good pilot: sidestep the nearest danger, drift toward the nearest spark. */
function autopilot(world) {
  const player = world.player;
  let danger = null;
  let dangerDist = 190;
  for (const orb of world.orbs) {
    const dist = Math.hypot(orb.x - player.x, orb.y - player.y);
    if (orb.y < player.y + 10 && dist < dangerDist) {
      danger = orb;
      dangerDist = dist;
    }
  }
  for (const enemy of world.enemies) {
    const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    if (enemy.y < player.y && dist < dangerDist) {
      danger = enemy;
      dangerDist = dist;
    }
  }
  let mx = 0;
  let my = 0;
  if (danger) {
    mx = danger.x >= player.x ? -1 : 1;
    if (danger.y > player.y - 60 && player.y > 200) my = -1;
  } else {
    let spark = null;
    let sparkDist = Infinity;
    for (const candidate of world.sparks) {
      // Sparks near the top are left to fall: chasing them hides the moth behind the score.
      if (candidate.y < 170) continue;
      const dist = Math.hypot(candidate.x - player.x, candidate.y - player.y);
      if (dist < sparkDist) {
        spark = candidate;
        sparkDist = dist;
      }
    }
    if (spark) {
      mx = spark.x > player.x + 10 ? 1 : spark.x < player.x - 10 ? -1 : 0;
      my = spark.y > player.y + 10 ? 1 : spark.y < player.y - 10 ? -1 : 0;
    } else {
      const centre = FIELD.width / 2;
      mx = player.x < centre - 24 ? 1 : player.x > centre + 24 ? -1 : 0;
      my = player.y < FIELD.height - 140 ? 1 : player.y > FIELD.height - 60 ? -1 : 0;
    }
  }
  // Never linger in the HUD band: drift back down below the score.
  if (player.y < 170) my = 1;
  return {
    mx,
    my,
    fire: true,
    surge: world.surge >= 100 && world.enemies.length >= 5,
    mouseActive: false,
    mouseX: player.x,
    mouseY: player.y,
  };
}

/** The careless pilot: chases sparks and never dodges, so the gloom catches it. */
function carelessPilot(world) {
  const player = world.player;
  let spark = null;
  let sparkDist = Infinity;
  for (const candidate of world.sparks) {
    const dist = Math.hypot(candidate.x - player.x, candidate.y - player.y);
    if (dist < sparkDist) {
      spark = candidate;
      sparkDist = dist;
    }
  }
  let mx = 0;
  let my = 0;
  if (spark) {
    mx = spark.x > player.x + 10 ? 1 : spark.x < player.x - 10 ? -1 : 0;
    my = spark.y > player.y + 10 ? 1 : spark.y < player.y - 10 ? -1 : 0;
  }
  return {
    mx,
    my,
    fire: true,
    surge: false,
    mouseActive: false,
    mouseX: player.x,
    mouseY: player.y,
  };
}

/**
 * Set `world` to the named scene (start, play, surge or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'surge' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / SAMPLE; index += 1) {
      world.step(SAMPLE, { mx: 0, my: 0, fire: false, surge: false, mouseActive: false, mouseX: 0, mouseY: 0 });
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.startGame();
  if (name === 'play') {
    for (let index = 0; index < PLAY_SECONDS / SAMPLE; index += 1) {
      world.step(SAMPLE, autopilot(world));
    }
    return { screen: SCREEN_PLAY, best: world.score };
  }
  if (name === 'surge') {
    for (let index = 0; index < SURGE_LIMIT_SECONDS / SAMPLE; index += 1) {
      world.step(SAMPLE, autopilot(world));
      if (world.surge >= 100) break;
    }
    world.surge = 100;
    world.step(SAMPLE, { mx: 0, my: 0, fire: false, surge: true, mouseActive: false, mouseX: 0, mouseY: 0 });
    // Catch the nova mid-bloom: the ring lives half a second, so 0.25 s after the burst.
    for (let index = 0; index < 0.25 / SAMPLE; index += 1) {
      world.step(SAMPLE, autopilot(world));
    }
    return { screen: SCREEN_PLAY, best: world.score };
  }
  for (let index = 0; index < END_LIMIT_SECONDS / SAMPLE; index += 1) {
    if (world.step(SAMPLE, carelessPilot(world)) & EVENT_OVER) break;
  }
  // Let the death flash fade and the explosion settle before the camera looks.
  for (let index = 0; index < 0.6 / SAMPLE; index += 1) {
    world.step(SAMPLE, { mx: 0, my: 0, fire: false, surge: false, mouseActive: false, mouseX: 0, mouseY: 0 });
  }
  const over = world.screen === SCREEN_OVER;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
}
