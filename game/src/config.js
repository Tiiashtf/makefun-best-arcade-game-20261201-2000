// EMBERLINE — tuning constants. One place for every number the game balances on:
// field size, player handling, enemy shapes, scoring and the wave curve.
export const FIELD = { width: 960, height: 640 };
export const STEP = 1 / 60;

export const COLORS = {
  skyTop: '#0b1030',
  skyBottom: '#1a0b2e',
  star: '#cfe8ff',
  player: '#7df9ff',
  playerCore: '#e8fdff',
  bullet: '#ffd166',
  spark: '#ffcf3f',
  sparkCore: '#fff3b0',
  wisp: '#ff5d8f',
  darter: '#c77dff',
  weaver: '#ff8c42',
  bulwark: '#ef476f',
  orb: '#ff4d6d',
  text: '#f4f6ff',
  dim: '#9aa7c7',
  surge: '#4cc9f0',
};

export const PLAYER = {
  radius: 13,
  speed: 340,
  accel: 2600,
  fireInterval: 0.14,
  bulletSpeed: 620,
  invulnSeconds: 2.0,
  startLives: 3,
};

export const SCORE = {
  wisp: 50,
  darter: 80,
  weaver: 120,
  bulwark: 400,
  spark: 25,
  graze: 10,
  waveClearBase: 200,
  waveClearPerWave: 100,
};

export const COMBO = {
  perPickup: 1,
  perGraze: 2,
  perKill: 1,
  stepsPerLevel: 8,
  maxMultiplier: 8,
  windowSeconds: 3.0,
};

export const SURGE = {
  perSpark: 9,
  perKill: 4,
  max: 100,
  damage: 6,
  radius: 420,
};

/** Enemy shape table: radius, hit points, base speed, score key. */
export const ENEMY = {
  wisp: { radius: 15, hp: 1, speed: 95, score: SCORE.wisp },
  darter: { radius: 14, hp: 2, speed: 70, score: SCORE.darter },
  weaver: { radius: 17, hp: 3, speed: 80, score: SCORE.weaver },
  bulwark: { radius: 34, hp: 9, speed: 34, score: SCORE.bulwark },
};

/** Which enemy kinds a wave may spawn, by wave number. */
export function kindsForWave(wave) {
  const kinds = ['wisp'];
  if (wave >= 2) kinds.push('darter');
  if (wave >= 3) kinds.push('weaver');
  if (wave >= 4) kinds.push('bulwark');
  return kinds;
}

/** Wave scaling: hit points and speed grow gently so wave 1 teaches and wave 6 bites. */
export function hpForWave(wave) {
  return 1 + Math.floor((wave - 1) / 3);
}
export function speedForWave(wave) {
  return Math.min(1.6, 1 + 0.05 * (wave - 1));
}
